import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  createTextTransfer,
  initImageTransfer,
  resolvePickupCodeWithFallback,
} from '../src/services/transfers'

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response
}

describe('transfers service', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  it('posts text transfers with an explicit once flag defaulting to false', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 'a', code: 'ABC123', pickupUrl: '/t/a', expiresAt: 'x', deleteToken: 'd' }))

    await createTextTransfer('hello')

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/transfers/text')
    expect(options?.method).toBe('POST')
    expect(JSON.parse(String(options?.body))).toEqual({ content: 'hello', once: false })
  })

  it('posts text transfers with once true when requested', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 'a', code: 'ABC123', pickupUrl: '/t/a', expiresAt: 'x', deleteToken: 'd' }))

    await createTextTransfer('hello', true)

    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body))
    expect(body.once).toBe(true)
  })

  it('posts image initialisation with an explicit once flag defaulting to false', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 'i', uploadUrl: 'http://upload', uploadToken: 'tok' }))

    await initImageTransfer('image/png', 1024)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/transfers/image/init')
    expect(JSON.parse(String(options?.body))).toEqual({ mimeType: 'image/png', sizeBytes: 1024, once: false })
  })

  it('posts image initialisation with once true when requested', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 'i', uploadUrl: 'http://upload', uploadToken: 'tok' }))

    await initImageTransfer('image/png', 1024, true)

    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body)).once).toBe(true)
  })

  it('falls back to the image code lookup only on 404', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/image/code/')) return jsonResponse(200, { id: 'image-id' })
      return jsonResponse(404, { code: 'NOT_FOUND' })
    })

    const resolved = await resolvePickupCodeWithFallback('ABC123')

    expect(resolved).toEqual({ id: 'image-id', kind: 'image' })
    expect(fetchMock.mock.calls.map((call) => String(call[0]))).toEqual([
      '/api/v1/transfers/code/ABC123',
      '/api/v1/transfers/image/code/ABC123',
    ])
  })

  it('does not fall back to the image code lookup for non-404 failures', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValue(jsonResponse(500, { code: 'SERVER_ERROR' }))

    await expect(resolvePickupCodeWithFallback('ABC123')).rejects.toBeInstanceOf(ApiError)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0][0])).toBe('/api/v1/transfers/code/ABC123')
  })

  it('reports the status of the original failure when the image fallback also fails', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/image/code/')) return jsonResponse(404, { code: 'NOT_FOUND' })
      return jsonResponse(404, { code: 'NOT_FOUND' })
    })

    await expect(resolvePickupCodeWithFallback('ABC123')).rejects.toMatchObject({ status: 404 })
  })

  it('resolves a text transfer code without touching the image endpoint', async () => {
    const fetchMock = vi.mocked(fetch)
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 'text-id' }))

    const resolved = await resolvePickupCodeWithFallback('ABC123')

    expect(resolved).toEqual({ id: 'text-id', kind: 'text' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
