import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import CreatedView from '../../src/views/CreatedView.vue'

const { replace, push } = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }))

vi.mock('vue-router', () => ({ useRouter: () => ({ replace, push }) }))
vi.mock('qrcode', () => ({ toDataURL: vi.fn(async () => 'data:image/png;base64,QR') }))

const NOW = new Date('2030-01-01T12:00:00Z')
const TRANSFER = {
  id: 'abc',
  code: 'AB12CD',
  pickupUrl: 'https://pastehub.test/t/abc',
  expiresAt: new Date(NOW.getTime() + 600_000).toISOString(),
  deleteToken: 'delete-token',
  once: false,
}

function storeTransfer(transfer: Record<string, unknown> = TRANSFER, kind?: 'image' | 'text') {
  sessionStorage.setItem('pastehub:transfer:abc', JSON.stringify(transfer))
  if (kind) sessionStorage.setItem('pastehub:transfer-kind:abc', kind)
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
  } as unknown as Response
}

async function mountView() {
  const wrapper = mount(CreatedView, { props: { id: 'abc' } })
  await vi.advanceTimersByTimeAsync(0)
  return wrapper
}

describe('CreatedView', () => {
  let fetchMock: ReturnType<typeof vi.fn>
  let writeText: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] })
    vi.setSystemTime(NOW)
    fetchMock = vi.fn(async () => jsonResponse({ opened: false }))
    vi.stubGlobal('fetch', fetchMock)
    writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    sessionStorage.clear()
    replace.mockReset()
    push.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    sessionStorage.clear()
  })

  it('shows the pickup code, QR and countdown for the stored transfer', async () => {
    storeTransfer()

    const wrapper = await mountView()

    expect(wrapper.get('[data-testid="code"]').text()).toBe('AB12CD')
    expect(wrapper.get('[data-testid="qr"]').attributes('src')).toBe('data:image/png;base64,QR')
    expect(wrapper.get('[data-testid="countdown"]').text()).toContain('10:00')
  })

  it('copies the pickup link and shows feedback', async () => {
    storeTransfer()

    const wrapper = await mountView()
    await wrapper.get('[data-testid="copy-link"]').trigger('click')

    expect(writeText).toHaveBeenCalledWith('https://pastehub.test/t/abc')
    expect(wrapper.get('[data-testid="copy-feedback"]').text()).toBe('Copied')
  })

  it('copies the pickup code and shows feedback', async () => {
    storeTransfer()

    const wrapper = await mountView()
    await wrapper.get('[data-testid="copy-code"]').trigger('click')

    expect(writeText).toHaveBeenCalledWith('AB12CD')
    expect(wrapper.get('[data-testid="copy-feedback"]').text()).toBe('Copied')
  })

  it('deletes the transfer with the delete token and clears the stored record', async () => {
    storeTransfer(TRANSFER, 'text')
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'DELETE') return jsonResponse(undefined, 204)
      return jsonResponse({ opened: false })
    })

    const wrapper = await mountView()
    await wrapper.get('[data-testid="delete"]').trigger('click')
    await vi.advanceTimersByTimeAsync(0)

    const deleteCall = fetchMock.mock.calls.find((call) => (call[1] as RequestInit | undefined)?.method === 'DELETE')
    expect(deleteCall?.[0]).toBe('/api/v1/transfers/abc')
    expect((deleteCall?.[1] as RequestInit).headers).toMatchObject({ Authorization: 'Bearer delete-token' })
    expect(sessionStorage.getItem('pastehub:transfer:abc')).toBeNull()
    expect(sessionStorage.getItem('pastehub:transfer-kind:abc')).toBeNull()
    expect(replace).toHaveBeenCalledWith('/expired')
  })

  it('deletes image transfers on the image endpoint', async () => {
    storeTransfer(TRANSFER, 'image')
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === 'DELETE') return jsonResponse(undefined, 204)
      return jsonResponse({ opened: false })
    })

    const wrapper = await mountView()
    await wrapper.get('[data-testid="delete"]').trigger('click')
    await vi.advanceTimersByTimeAsync(0)

    const deleteCall = fetchMock.mock.calls.find((call) => (call[1] as RequestInit | undefined)?.method === 'DELETE')
    expect(deleteCall?.[0]).toBe('/api/v1/transfers/image/abc')
  })

  it('polls the status endpoint with the delete token', async () => {
    storeTransfer()

    await mountView()

    const statusCall = fetchMock.mock.calls.find((call) => String(call[0]).endsWith('/status'))
    expect(statusCall?.[0]).toBe('/api/v1/transfers/abc/status')
    expect((statusCall?.[1] as RequestInit).headers).toMatchObject({ Authorization: 'Bearer delete-token' })
  })

  it('disables sharing once a one-time transfer has been opened', async () => {
    storeTransfer({ ...TRANSFER, once: true })
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/status')) return jsonResponse({ opened: true })
      return jsonResponse({ opened: false })
    })

    const wrapper = await mountView()

    expect(wrapper.get('[data-testid="copy-link"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="copy-code"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="opened-notice"]').exists()).toBe(true)
  })

  it('keeps sharing enabled for repeatable transfers even after they are opened', async () => {
    storeTransfer({ ...TRANSFER, once: false })
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/status')) return jsonResponse({ opened: true })
      return jsonResponse({ opened: false })
    })

    const wrapper = await mountView()

    expect(wrapper.get('[data-testid="copy-link"]').attributes('disabled')).toBeUndefined()
    expect(wrapper.find('[data-testid="opened-notice"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Picked up')
  })

  it('sends the sender back to the composer instead of replaying stored plaintext', async () => {
    storeTransfer({ ...TRANSFER, once: true })
    // Plaintext is never persisted, so a leftover record must not be replayed.
    sessionStorage.setItem('pastehub:transfer-content:abc', 'hello once')
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      if (String(input).endsWith('/text')) {
        return jsonResponse({ id: 'new-id', code: 'ZZ99YY', pickupUrl: '/t/new-id', expiresAt: 'x', deleteToken: 'tok2', once: true }, 201)
      }
      return jsonResponse({ opened: false })
    })

    const wrapper = await mountView()
    await wrapper.get('[data-testid="send-again"]').trigger('click')
    await vi.advanceTimersByTimeAsync(0)

    expect(fetchMock.mock.calls.find((call) => String(call[0]).endsWith('/text'))).toBeUndefined()
    expect(push).toHaveBeenCalledWith('/')
    expect(sessionStorage.getItem('pastehub:transfer-content:abc')).toBeNull()
  })

  it('falls back to the composer when the original content is unknown', async () => {
    storeTransfer({ ...TRANSFER, once: true })

    const wrapper = await mountView()
    await wrapper.get('[data-testid="send-again"]').trigger('click')
    await vi.advanceTimersByTimeAsync(0)

    expect(push).toHaveBeenCalledWith('/')
  })
})
