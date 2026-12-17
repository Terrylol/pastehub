import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PickupView from '../../src/views/PickupView.vue'

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }))

vi.mock('vue-router', () => ({ useRouter: () => ({ replace, push: vi.fn() }) }))

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
  } as unknown as Response
}

function bytesResponse(bytes: BlobPart[], type = 'image/png'): Response {
  return {
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': type }),
    blob: async () => new Blob(bytes, { type }),
  } as unknown as Response
}

const EXPIRES_AT = new Date(Date.now() + 600_000).toISOString()

async function mountView() {
  const wrapper = mount(PickupView, { props: { id: 'abc' } })
  await vi.advanceTimersByTimeAsync(0)
  return wrapper
}

describe('PickupView', () => {
  let fetchMock: ReturnType<typeof vi.fn>
  let writeText: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] })
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    URL.createObjectURL = vi.fn(() => 'blob:mock-url')
    URL.revokeObjectURL = vi.fn()
    replace.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('opens a repeatable transfer automatically', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/meta')) return jsonResponse({ once: false, kind: 'text', expiresAt: EXPIRES_AT })
      if (String(input).endsWith('/open')) return jsonResponse({ content: 'hello world', expiresAt: EXPIRES_AT })
      return jsonResponse({}, 404)
    })

    const wrapper = await mountView()

    expect(fetchMock.mock.calls.map((call) => String(call[0]))).toEqual([
      '/api/v1/transfers/abc/meta',
      '/api/v1/transfers/abc/open',
    ])
    expect(wrapper.get('[data-testid="content"]').text()).toBe('hello world')
  })

  it('waits for an explicit action before opening a one-time transfer', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/meta')) return jsonResponse({ once: true, kind: 'text', expiresAt: EXPIRES_AT })
      if (String(input).endsWith('/open')) return jsonResponse({ content: 'secret', expiresAt: EXPIRES_AT })
      return jsonResponse({}, 404)
    })

    const wrapper = await mountView()

    expect(fetchMock.mock.calls.map((call) => String(call[0]))).toEqual(['/api/v1/transfers/abc/meta'])
    expect(wrapper.get('[data-testid="open-once"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="content"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="copy"]').exists()).toBe(false)
    void wrapper.get('[data-testid="open-once"]').trigger('click')

    await wrapper.get('[data-testid="open-once"]').trigger('click')
    await vi.advanceTimersByTimeAsync(0)

    expect(fetchMock.mock.calls.map((call) => String(call[0]))).toEqual([
      '/api/v1/transfers/abc/meta',
      '/api/v1/transfers/abc/open',
    ])
    expect(wrapper.get('[data-testid="content"]').text()).toBe('secret')
  })

  it('copies the received text with feedback', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/meta')) return jsonResponse({ once: false, kind: 'text', expiresAt: EXPIRES_AT })
      return jsonResponse({ content: 'hello world', expiresAt: EXPIRES_AT })
    })

    const wrapper = await mountView()
    await wrapper.get('[data-testid="copy"]').trigger('click')

    expect(writeText).toHaveBeenCalledWith('hello world')
    expect(wrapper.get('[data-testid="copy-feedback"]').text()).toBe('Copied')
  })

  it('keeps a blob url for the image so saving survives the short lived download url', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/meta')) return jsonResponse({ once: false, kind: 'image', expiresAt: EXPIRES_AT })
      return bytesResponse([new Uint8Array([1, 2, 3])], 'image/png')
    })

    const wrapper = await mountView()

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
    expect(wrapper.get('[data-testid="image"]').attributes('src')).toBe('blob:mock-url')
    expect(wrapper.get('[data-testid="save-image"]').attributes('href')).toBe('blob:mock-url')
  })

  it('releases the blob url and timers when the view is left', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/meta')) return jsonResponse({ once: false, kind: 'image', expiresAt: EXPIRES_AT })
      return bytesResponse([new Uint8Array([1, 2, 3])], 'image/png')
    })

    const wrapper = await mountView()
    wrapper.unmount()

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })

  it('shows an unavailable message when the transfer is gone', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ code: 'TRANSFER_UNAVAILABLE' }, 404))

    const wrapper = await mountView()

    expect(wrapper.get('[data-testid="error-unavailable"]').exists()).toBe(true)
    expect(replace).not.toHaveBeenCalled()
  })

  it('tells the receiver when a one-time transfer was already opened', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/meta')) return jsonResponse({ once: true, kind: 'text', expiresAt: EXPIRES_AT })
      return jsonResponse({ code: 'TRANSFER_UNAVAILABLE' }, 404)
    })

    const wrapper = await mountView()
    await wrapper.get('[data-testid="open-once"]').trigger('click')
    await vi.advanceTimersByTimeAsync(0)

    expect(wrapper.get('[data-testid="error-opened"]').exists()).toBe(true)
  })

  it('offers a retry when the network fails', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/meta')) return jsonResponse({ once: false, kind: 'text', expiresAt: EXPIRES_AT })
      throw new TypeError('offline')
    })

    const wrapper = await mountView()

    expect(wrapper.get('[data-testid="error-network"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="retry"]').exists()).toBe(true)
  })
})
