<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { toDataURL } from 'qrcode'
import { tr } from '../i18n'
import {
  clearStoredTransfer,
  createTextTransferWith,
  deleteTransferByKind,
  fetchTransferStatus,
  forgetTransferContent,
  readStoredTransfer,
  readTransferContent,
  storeCreatedTransfer,
  storedTransferKind,
  type TransferKind,
} from '../services/transferResults'

const props = defineProps<{ id: string }>()
const router = useRouter()

const transfer = ref(readStoredTransfer(props.id))
const kind = ref<TransferKind>(storedTransferKind(props.id) ?? 'text')
const qr = ref('')
const left = ref(600)
const canShare = typeof navigator.share === 'function'
async function share() {
  if (!transfer.value || sharingLocked.value || expired.value) return
  try { await navigator.share({ url: transfer.value.pickupUrl }) }
  catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) await copyText(transfer.value.pickupUrl) }
}
const countdown = ref('')
const copyFeedback = ref('')
const opened = ref(false)
const expired = ref(false)
const deleting = ref(false)
const error = ref('')

/** A one-time transfer stops being shareable as soon as the receiver opened it. */
const sharingLocked = computed(() => transfer.value?.once === true && opened.value)

let countdownTimer: number | undefined
let pollTimer: number | undefined

function stopTimers() {
  if (countdownTimer !== undefined) {
    window.clearInterval(countdownTimer)
    countdownTimer = undefined
  }
  if (pollTimer !== undefined) {
    window.clearInterval(pollTimer)
    pollTimer = undefined
  }
}

function tick() {
  if (!transfer.value) return
  const remaining = Math.ceil((new Date(transfer.value.expiresAt).getTime() - Date.now()) / 1000)
  left.value = Math.max(0, remaining)
  if (remaining <= 0) {
    countdown.value = tr('Expired', '已过期')
    expired.value = true
    stopTimers()
    return
  }
  const minutes = Math.floor(remaining / 60)
  const seconds = remaining % 60
  countdown.value = `${minutes}:${String(seconds).padStart(2, '0')}`
}

async function pollStatus() {
  if (!transfer.value?.deleteToken) return
  try {
    const status = await fetchTransferStatus(props.id, transfer.value.deleteToken)
    if (status.opened) opened.value = true
  } catch {
    /* status is best effort, sharing stays available */
  }
}

async function copyText(value: string) {
  if (sharingLocked.value || expired.value) return
  try {
    await navigator.clipboard.writeText(value)
    copyFeedback.value = tr('Copied', '已复制')
  } catch {
    copyFeedback.value = tr('Copy failed', '复制失败')
  }
}

async function remove() {
  if (!transfer.value || deleting.value) return
  deleting.value = true
  error.value = ''
  try {
    await deleteTransferByKind(props.id, kind.value, transfer.value.deleteToken)
    clearStoredTransfer(props.id)
    stopTimers()
    await router.replace('/expired')
  } catch {
    error.value = tr('Could not delete this transfer.', '无法删除该投递。')
  } finally {
    deleting.value = false
  }
}

/**
 * The plaintext of a transfer is never persisted, so a resend cannot replay it: the
 * sender is sent back to the composer to write a fresh one-time transfer.
 */
async function sendAgain() {
  const content = readTransferContent(props.id)
  if (!content) {
    await router.push('/')
    return
  }
  try {
    const created = await createTextTransferWith(content, transfer.value?.once === true)
    storeCreatedTransfer(created, 'text')
    await router.push(`/created/${created.id}`)
  } catch {
    await router.push('/')
  }
}

onMounted(async () => {
  forgetTransferContent(props.id)
  if (!transfer.value) {
    await router.replace('/expired')
    return
  }
  tick()
  countdownTimer = window.setInterval(tick, 1000)
  await pollStatus()
  pollTimer = window.setInterval(() => {
    void pollStatus()
  }, 5000)
  try {
    qr.value = await toDataURL(transfer.value.pickupUrl, {
      margin: 1,
      width: 260,
      color: { dark: '#122035', light: '#ffffff' },
    })
  } catch {
    qr.value = ''
  }
})

onBeforeUnmount(() => {
  stopTimers()
})
</script>

<template>
  <section class="result-minimal">
    <h1 class="success"><svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>{{ tr('Sent.', '已发送。') }}</h1>
    <p class="hint">{{ tr('Scan or enter the code on another device.', '在另一台设备上扫码或输入取件码。') }}</p>
    <article v-if="transfer" class="sent-details">
      <img
        v-if="qr"
        data-testid="qr"
        class="result-qr"
        :src="qr"
        :alt="tr('Pickup QR code', '取件二维码')"
      />
      <strong data-testid="code" class="result-code">{{ transfer.code }}</strong>
      <p class="state" :class="{ opened }" v-if="!sharingLocked && !expired" aria-live="polite">{{ opened ? tr('Picked up', '已提取') : tr('Waiting for pickup', '等待提取') }}</p>
      <p v-if="sharingLocked" data-testid="opened-notice" class="result-notice">
        {{ tr('This one-time transfer has already been opened.', '这条一次性投递已经被打开过了。') }}
      </p>
      <div class="result-meta"><progress aria-hidden="true" max="600" :value="left"/>
        <span data-testid="countdown" class="countdown">{{ tr('Expires in', '剩余') }} {{ countdown }}</span>
      </div>
      <div class="result-actions">
        <button
          data-testid="copy-link"
          class="quiet-action"
          :disabled="sharingLocked || expired"
          @click="copyText(transfer.pickupUrl)"
        >
          {{ tr('Copy link', '复制链接') }}
        </button>
        <button
          data-testid="copy-code"
          class="quiet-action"
          :disabled="sharingLocked || expired"
          @click="copyText(transfer.code)"
        >
          {{ tr('Copy code', '复制码') }}
        </button>
        <button v-if="canShare" class="quiet-action" :disabled="sharingLocked || expired" @click="share">{{ tr('Share','分享') }}</button>
        </div><div class="secondary">
        <button data-testid="send-again" class="quiet-action" :disabled="deleting" @click="sendAgain">
          {{ tr('Create a new delivery', '创建新的投递') }}
        </button>
        <button data-testid="delete" class="quiet-action" :disabled="deleting" @click="remove">
          {{ deleting ? tr('Deleting…', '删除中…') : tr('Delete', '删除') }}
        </button>
      </div>
      <p v-if="error" data-testid="delete-error" class="result-error">{{ error }}</p>
      <span data-testid="copy-feedback" class="copy-feedback" role="status">{{ copyFeedback }}</span>
    </article>
  </section>
</template>
