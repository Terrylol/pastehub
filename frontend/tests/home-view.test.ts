import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import HomeView from '../src/views/HomeView.vue'

function jsonResponse(status: number, body: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response
}

const createdTransfer = { id: 't1', code: 'ABC123', pickupUrl: '/t/t1', expiresAt: '2030-01-01T00:00:00Z', deleteToken: 'tok' }

let router: Router
let fetchMock: ReturnType<typeof vi.fn>

async function mountHome() {
  const wrapper = mount(HomeView, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

beforeEach(async () => {
  localStorage.clear()
  sessionStorage.clear()
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-image')
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: HomeView },
      { path: '/created/:id', component: { template: '<div />' } },
      { path: '/t/:id', component: { template: '<div />' } },
    ],
  })
  await router.push('/')
  await router.isReady()
})

describe('home view', () => {
  it('sends text with once disabled by default', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, createdTransfer))
    const wrapper = await mountHome()

    await wrapper.find('textarea').setValue('hello world')
    await wrapper.find('textarea').trigger('keydown', { key: 'Enter', ctrlKey: true })
    await flushPromises()

    const [url, options] = fetchMock.mock.calls[0]
    expect(String(url)).toBe('/api/v1/transfers/text')
    expect(JSON.parse(String(options.body))).toEqual({ content: 'hello world', once: false })
    expect(router.currentRoute.value.path).toBe('/created/t1')
  })

  it('sends text with meta+enter', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, createdTransfer))
    const wrapper = await mountHome()

    await wrapper.find('textarea').setValue('hello world')
    await wrapper.find('textarea').trigger('keydown', { key: 'Enter', metaKey: true })
    await flushPromises()

    expect(fetchMock).toHaveBeenCalled()
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body)).content).toBe('hello world')
  })

  it('sends text with once enabled when the checkbox is ticked', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, createdTransfer))
    const wrapper = await mountHome()

    const checkbox = wrapper.find('input[type="checkbox"]')
    expect((checkbox.element as HTMLInputElement).checked).toBe(false)

    await checkbox.setValue(true)
    await wrapper.find('textarea').setValue('one shot')
    await wrapper.find('textarea').trigger('keydown', { key: 'Enter', ctrlKey: true })
    await flushPromises()

    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body))).toEqual({ content: 'one shot', once: true })
  })

  it('stores the once flag in the session transfer object', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, createdTransfer))
    const wrapper = await mountHome()

    await wrapper.find('input[type="checkbox"]').setValue(true)
    await wrapper.find('textarea').setValue('one shot')
    await wrapper.find('textarea').trigger('keydown', { key: 'Enter', ctrlKey: true })
    await flushPromises()

    const stored = JSON.parse(sessionStorage.getItem('pastehub:transfer:t1') ?? '{}')
    expect(stored.once).toBe(true)
    expect(stored.code).toBe('ABC123')
  })

  it('accepts a dropped image and keeps the transfer kind', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/image/init')) return jsonResponse(201, { id: 'i1', uploadUrl: 'http://upload/x', uploadToken: 'ut' })
      if (url.includes('/image/complete')) return jsonResponse(200, { ...createdTransfer, id: 'i1', kind: 'image' })
      return jsonResponse(200, {})
    })
    const wrapper = await mountHome()

    const file = new File(['binary'], 'shot.png', { type: 'image/png' })
    const drop = new Event('drop', { bubbles: true, cancelable: true }) as Event & { dataTransfer: unknown }
    Object.defineProperty(drop, 'dataTransfer', { value: { files: [file], types: ['Files'] } })
    wrapper.find('.demo-composer').element.dispatchEvent(drop)
    await flushPromises()

    expect(wrapper.find('.demo-image-state').exists()).toBe(true)

    await wrapper.find('input[type="checkbox"]').setValue(true)
    await wrapper.find('form.demo-composer').trigger('submit')
    await flushPromises()

    const initCall = fetchMock.mock.calls.find((call) => String(call[0]).includes('/image/init'))
    expect(JSON.parse(String(initCall?.[1].body))).toEqual({ mimeType: 'image/png', sizeBytes: file.size, once: true })
    expect(sessionStorage.getItem('pastehub:transfer-kind:i1')).toBe('image')
    expect(JSON.parse(sessionStorage.getItem('pastehub:transfer:i1') ?? '{}').once).toBe(true)
  })

  it('restores the previous draft when escape is pressed after dropping an image', async () => {
    const wrapper = await mountHome()

    await wrapper.find('textarea').setValue('draft text')
    const file = new File(['binary'], 'shot.png', { type: 'image/png' })
    const drop = new Event('drop', { bubbles: true, cancelable: true }) as Event & { dataTransfer: unknown }
    Object.defineProperty(drop, 'dataTransfer', { value: { files: [file], types: ['Files'] } })
    wrapper.find('.demo-composer').element.dispatchEvent(drop)
    await flushPromises()
    expect(wrapper.find('.demo-image-state').exists()).toBe(true)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()

    expect(wrapper.find('.demo-image-state').exists()).toBe(false)
    expect((wrapper.find('textarea').element as HTMLTextAreaElement).value).toBe('draft text')
  })

  it('opens a typed code once on the sixth character', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 'picked' }))
    const wrapper = await mountHome()
    const digits = wrapper.findAll('.demo-code-boxes input')
    for (const [index, digit] of [...'abc123'].entries()) await digits[index]!.setValue(digit)
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.path).toBe('/t/picked')
  })

  it('picks up automatically when a full code is pasted', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/code/')) return jsonResponse(200, { id: 'picked' })
      return jsonResponse(404, {})
    })
    const wrapper = await mountHome()

    const paste = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown }
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => 'ABC123', files: [] } })
    wrapper.find('.demo-code-boxes').element.dispatchEvent(paste)
    await flushPromises()

    expect(String(fetchMock.mock.calls[0][0])).toBe('/api/v1/transfers/code/ABC123')
    expect(router.currentRoute.value.path).toBe('/t/picked')
  })

  it('does not fall back to the image code lookup when the failure is not a 404', async () => {
    fetchMock.mockResolvedValue(jsonResponse(500, { code: 'SERVER_ERROR' }))
    const wrapper = await mountHome()

    const paste = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown }
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => 'ABC123', files: [] } })
    wrapper.find('.demo-code-boxes').element.dispatchEvent(paste)
    await flushPromises()

    expect(fetchMock.mock.calls.every((call) => !String(call[0]).includes('/image/code/'))).toBe(true)
    expect(wrapper.find('.demo-pickup .form-error').exists()).toBe(true)
  })
})
