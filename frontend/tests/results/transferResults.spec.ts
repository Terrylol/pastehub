import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  TransferFailure,
  clearStoredTransfer,
  createTextTransferWith,
  deleteTransferByKind,
  fetchTransferMeta,
  fetchTransferStatus,
  getTransferContent,
  openTransfer,
  readStoredTransfer,
  readTransferContent,
  rememberTransferContent,
  storedTransferKind,
  storeCreatedTransfer,
  type TransferMeta,
} from '../../src/services/transferResults'

const jsonResponse = (body: unknown, status = 200): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
  }) as unknown as Response

const bytesResponse = (bytes: BlobPart[], type = 'image/png', status = 200): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': type }),
    blob: async () => new Blob(bytes, { type }),
  }) as unknown as Response

describe('transfer results service', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    URL.createObjectURL = vi.fn(() => 'blob:mock-url')
    URL.revokeObjectURL = vi.fn()
    sessionStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    sessionStorage.clear()
  })

  it('reads transfer metadata from the meta endpoint', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ once: true, kind: 'text', expiresAt: '2030-01-01T00:00:00Z' }))

    const meta: TransferMeta = await fetchTransferMeta('abc')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/transfers/abc/meta')
    expect(meta).toEqual({ once: true, kind: 'text', expiresAt: '2030-01-01T00:00:00Z' })
  })

  it('normalises unknown kinds to text', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ once: false, kind: 'binary', expiresAt: '2030-01-01T00:00:00Z' }))

    await expect(fetchTransferMeta('abc')).resolves.toMatchObject({ once: false, kind: 'text' })
  })

  it('opens a text transfer and returns the content', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ content: 'hello world', expiresAt: '2030-01-01T00:00:00Z' }))

    const opened = await openTransfer('abc', 'text')

    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/transfers/abc/open')
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST' })
    expect(opened).toEqual({ kind: 'text', content: 'hello world', expiresAt: '2030-01-01T00:00:00Z' })
  })

  it('opens an image transfer and keeps an object url for saving', async () => {
    fetchMock.mockResolvedValue(bytesResponse([new Uint8Array([1, 2, 3])], 'image/png'))

    const opened = await openTransfer('abc', 'image', '2030-01-01T00:00:00Z')

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
    expect(opened).toEqual({ kind: 'image', objectUrl: 'blob:mock-url', mimeType: 'image/png', expiresAt: '2030-01-01T00:00:00Z' })
  })

  it('reads the open status with the delete token', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ opened: true }))

    const status = await fetchTransferStatus('abc', 'secret-token')

    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/transfers/abc/status')
    expect((fetchMock.mock.calls[0][1].headers as Record<string, string>).Authorization).toBe('Bearer secret-token')
    expect(status).toEqual({ opened: true })
  })

  it('classifies failures by kind', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ code: 'TRANSFER_UNAVAILABLE' }, 404))
    await expect(fetchTransferMeta('abc')).rejects.toMatchObject({ kind: 'unavailable' })

    fetchMock.mockResolvedValueOnce(jsonResponse({ code: 'TRANSFER_ALREADY_OPENED' }, 409))
    await expect(openTransfer('abc', 'text')).rejects.toMatchObject({ kind: 'already-opened' })

    fetchMock.mockResolvedValueOnce(jsonResponse({ code: 'NOPE' }, 403))
    await expect(openTransfer('abc', 'text')).rejects.toMatchObject({ kind: 'forbidden' })

    fetchMock.mockResolvedValueOnce(jsonResponse({ code: 'SLOW_DOWN' }, 429))
    await expect(openTransfer('abc', 'text')).rejects.toMatchObject({ kind: 'rate-limited' })

    fetchMock.mockResolvedValueOnce(jsonResponse({ code: 'BOOM' }, 500))
    await expect(openTransfer('abc', 'text')).rejects.toMatchObject({ kind: 'server' })

    fetchMock.mockRejectedValueOnce(new TypeError('offline'))
    await expect(openTransfer('abc', 'text')).rejects.toMatchObject({ kind: 'network' })
  })

  it('reports every failure as a TransferFailure', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ code: 'TRANSFER_UNAVAILABLE' }, 404))

    const error = await fetchTransferMeta('abc').catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(TransferFailure)
    expect((error as TransferFailure).status).toBe(404)
  })

  it('deletes text and image transfers on their own endpoints', async () => {
    fetchMock.mockResolvedValue(jsonResponse(undefined, 204))

    await deleteTransferByKind('abc', 'text', 'tok')
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/transfers/abc')
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'DELETE' })
    expect((fetchMock.mock.calls[0][1].headers as Record<string, string>).Authorization).toBe('Bearer tok')

    await deleteTransferByKind('abc', 'image', 'tok')
    expect(fetchMock.mock.calls[1][0]).toBe('/api/v1/transfers/image/abc')
  })

  it('creates a replacement transfer keeping the once flag', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 'new-id', code: 'ZZ11YY', pickupUrl: '/t/new-id', expiresAt: 'x', deleteToken: 'tok', once: true }, 201))

    const created = await createTextTransferWith('hello', true)

    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/transfers/text')
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body))).toEqual({ content: 'hello', once: true })
    expect(created).toMatchObject({ id: 'new-id', once: true })
  })

  it('reads legacy content only for repeatable transfers', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ content: 'hello', expiresAt: 'x' }))

    await expect(getTransferContent('abc')).resolves.toBe('hello')
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/transfers/abc')
  })

  it('stores, reads and clears the sender record', () => {
    storeCreatedTransfer({ id: 'abc', code: 'AB12CD', pickupUrl: 'https://pastehub.test/t/abc', expiresAt: '2030-01-01T00:00:00Z', deleteToken: 'tok', once: true }, 'image')

    expect(readStoredTransfer('abc')).toMatchObject({ code: 'AB12CD', once: true })
    expect(storedTransferKind('abc')).toBe('image')
    expect(sessionStorage.getItem('pastehub:transfer:abc')).not.toBeNull()

    clearStoredTransfer('abc')

    expect(sessionStorage.getItem('pastehub:transfer:abc')).toBeNull()
    expect(sessionStorage.getItem('pastehub:transfer-kind:abc')).toBeNull()
    expect(readStoredTransfer('abc')).toBeNull()
  })

  it('keeps the sender content in memory only, never in storage', () => {
    rememberTransferContent('abc', 'hello')

    expect(readTransferContent('abc')).toBe('hello')
    expect(readTransferContent('missing')).toBeNull()
    expect(sessionStorage.getItem('pastehub:transfer-content:abc')).toBeNull()
  })

  it('survives corrupt session storage', () => {
    sessionStorage.setItem('pastehub:transfer:abc', '{not json')

    expect(readStoredTransfer('abc')).toBeNull()
  })
})
