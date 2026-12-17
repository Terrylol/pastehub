/**
 * Result-page helpers: read transfer metadata, redeem (open) a transfer, delete it and
 * keep the small amount of sender state the result pages need.
 */

export type TransferKind = 'text' | 'image'

export interface TransferMeta {
  once: boolean
  kind: TransferKind
  expiresAt: string
}

export interface CreatedTransfer {
  id: string
  code: string
  pickupUrl: string
  expiresAt: string
  deleteToken: string
  once?: boolean
}

export type StoredTransfer = CreatedTransfer

export interface OpenedTextTransfer {
  kind: 'text'
  content: string
  expiresAt: string
}

export interface OpenedImageTransfer {
  kind: 'image'
  objectUrl: string
  mimeType: string
  expiresAt: string
}

export type OpenedTransfer = OpenedTextTransfer | OpenedImageTransfer

export type TransferFailureKind =
  | 'unavailable'
  | 'already-opened'
  | 'forbidden'
  | 'rate-limited'
  | 'server'
  | 'network'
  | 'unknown'

/** Every failed request surfaces as a TransferFailure so callers can branch on `kind`. */
export class TransferFailure extends Error {
  readonly kind: TransferFailureKind
  readonly status: number
  readonly code: string | undefined

  constructor(kind: TransferFailureKind, status = 0, code?: string) {
    super(code || kind)
    this.name = 'TransferFailure'
    this.kind = kind
    this.status = status
    this.code = code
  }
}

const API_BASE = '/api/v1/transfers'

const transferKey = (id: string) => `pastehub:transfer:${id}`
const kindKey = (id: string) => `pastehub:transfer-kind:${id}`
const contentKey = (id: string) => `pastehub:transfer-content:${id}`

/**
 * Plaintext content is kept in memory only. It is never written to storage, so a transfer
 * can never be replayed from a persisted record.
 */
const contentMemory = new Map<string, string>()

function storage(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

/* ------------------------------------------------------------------ sender state */

export function storeCreatedTransfer(transfer: CreatedTransfer, kind: TransferKind = 'text'): void {
  const store = storage()
  if (!store) return
  store.setItem(transferKey(transfer.id), JSON.stringify(transfer))
  store.setItem(kindKey(transfer.id), kind)
}

export function readStoredTransfer(id: string): StoredTransfer | null {
  const store = storage()
  if (!store) return null
  try {
    const raw = store.getItem(transferKey(id))
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredTransfer
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

export function storedTransferKind(id: string): TransferKind | null {
  const store = storage()
  if (!store) return null
  const raw = store.getItem(kindKey(id))
  return raw === 'image' ? 'image' : raw === 'text' ? 'text' : null
}

export function clearStoredTransfer(id: string): void {
  const store = storage()
  if (!store) return
  store.removeItem(transferKey(id))
  store.removeItem(kindKey(id))
  store.removeItem(contentKey(id))
  contentMemory.delete(id)
}

export function rememberTransferContent(id: string, content: string): void {
  contentMemory.set(id, content)
}

export function readTransferContent(id: string): string | null {
  const value = contentMemory.get(id)
  return value === undefined ? null : value
}

/** Drops any leftover plaintext record so nothing sensitive lingers in storage. */
export function forgetTransferContent(id: string): void {
  const store = storage()
  if (store) store.removeItem(contentKey(id))
  contentMemory.delete(id)
}

/* ------------------------------------------------------------------- api access */

function classify(status: number, code?: string): TransferFailureKind {
  if (code === 'TRANSFER_ALREADY_OPENED' || status === 409) return 'already-opened'
  if (code === 'TRANSFER_UNAVAILABLE' || status === 404) return 'unavailable'
  if (status === 403) return 'forbidden'
  if (status === 429) return 'rate-limited'
  if (status >= 500) return 'server'
  return 'unknown'
}

async function readErrorCode(response: Response): Promise<string | undefined> {
  try {
    const body = (await response.json()) as { code?: string } | undefined
    return typeof body?.code === 'string' ? body.code : undefined
  } catch {
    return undefined
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { Accept: 'application/json', ...(options.headers as Record<string, string> | undefined) },
    })
  } catch {
    throw new TransferFailure('network', 0)
  }
  if (!response.ok) {
    const code = await readErrorCode(response)
    throw new TransferFailure(classify(response.status, code), response.status, code)
  }
  if (response.status === 204) return undefined as T
  try {
    return (await response.json()) as T
  } catch {
    throw new TransferFailure('server', response.status)
  }
}

export async function fetchTransferMeta(id: string): Promise<TransferMeta> {
  const body = await request<{ once?: boolean; kind?: string; expiresAt?: string }>(`/${encodeURIComponent(id)}/meta`)
  return {
    once: body?.once === true,
    kind: body?.kind === 'image' ? 'image' : 'text',
    expiresAt: typeof body?.expiresAt === 'string' ? body.expiresAt : '',
  }
}

export async function fetchTransferStatus(id: string, token: string): Promise<{ opened: boolean }> {
  const body = await request<{ opened?: boolean }>(`/${encodeURIComponent(id)}/status`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return { opened: body?.opened === true }
}

/**
 * Redeems a transfer. Text comes back as JSON, images as raw bytes that are turned into
 * an object url so the receiver can still save them after the download url expired.
 */
export async function openTransfer(id: string, kind: TransferKind, expiresAt = ''): Promise<OpenedTransfer> {
  if (kind === 'image') {
    let response: Response
    try {
      response = await fetch(`${API_BASE}/${encodeURIComponent(id)}/open`, {
        method: 'POST',
        headers: { Accept: 'image/*' },
      })
    } catch {
      throw new TransferFailure('network', 0)
    }
    if (!response.ok) {
      const code = await readErrorCode(response)
      throw new TransferFailure(classify(response.status, code), response.status, code)
    }
    const blob = await response.blob()
    return {
      kind: 'image',
      objectUrl: URL.createObjectURL(blob),
      mimeType: blob.type || response.headers?.get('content-type') || 'image/png',
      expiresAt,
    }
  }

  const body = await request<{ content?: string; expiresAt?: string }>(`/${encodeURIComponent(id)}/open`, {
    method: 'POST',
  })
  return {
    kind: 'text',
    content: typeof body?.content === 'string' ? body.content : '',
    expiresAt: typeof body?.expiresAt === 'string' ? body.expiresAt : expiresAt,
  }
}

export async function deleteTransferByKind(id: string, kind: TransferKind, token: string): Promise<void> {
  const path = kind === 'image' ? `/image/${encodeURIComponent(id)}` : `/${encodeURIComponent(id)}`
  await request<void>(path, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
}

export async function createTextTransferWith(content: string, once: boolean): Promise<CreatedTransfer> {
  const created = await request<CreatedTransfer>('/text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, once }),
  })
  return { ...created, once: created?.once ?? once }
}

/** Legacy repeatable-only endpoint: a one-time transfer is never readable through it. */
export async function getTransferContent(id: string): Promise<string> {
  const body = await request<{ content?: string }>(`/${encodeURIComponent(id)}`)
  return typeof body?.content === 'string' ? body.content : ''
}
