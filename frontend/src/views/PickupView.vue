<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { tr } from '../i18n'
import {
  fetchTransferMeta,
  openTransfer,
  TransferFailure,
  type TransferKind,
} from '../services/transferResults'

const props = defineProps<{ id: string }>()
const router = useRouter()

type ViewError = '' | 'unavailable' | 'opened' | 'network' | 'unknown'

const loading = ref(true)
const content = ref('')
const imageUrl = ref('')
const kind = ref<TransferKind>('text')
const once = ref(false)
const expiresAt = ref('')
const countdown = ref('')
const copyFeedback = ref('')
const error = ref<ViewError>('')

let objectUrl = ''
let countdownTimer: number | undefined

const needsExplicitOpen = computed(() => once.value && !error.value && !content.value && !imageUrl.value)

function stopTimers() {
  if (countdownTimer !== undefined) {
    window.clearInterval(countdownTimer)
    countdownTimer = undefined
  }
}

function releaseBlob() {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl)
    objectUrl = ''
  }
}

function tick() {
  if (!expiresAt.value) return
  const remaining = Math.ceil((new Date(expiresAt.value).getTime() - Date.now()) / 1000)
  if (remaining <= 0) {
    countdown.value = tr('Expired', '已过期')
    stopTimers()
    return
  }
  const minutes = Math.floor(remaining / 60)
  const seconds = remaining % 60
  countdown.value = `${minutes}:${String(seconds).padStart(2, '0')}`
}

/**
 * A one-time transfer that cannot be opened any more was consumed by somebody else,
 * so it reads as "already opened" rather than "gone".
 */
function classifyError(caught: unknown): ViewError {
  if (caught instanceof TransferFailure) {
    if (caught.kind === 'network') return 'network'
    if (caught.kind === 'already-opened') return 'opened'
    if (caught.kind === 'unavailable') return once.value ? 'opened' : 'unavailable'
    return 'unknown'
  }
  return 'unknown'
}

const opening = ref(false)
async function open() {
  if (opening.value || content.value || imageUrl.value) return
  opening.value = true
  error.value = ''
  try {
    const opened = await openTransfer(props.id, kind.value, expiresAt.value)
    if (opened.kind === 'image') {
      releaseBlob()
      objectUrl = opened.objectUrl
      imageUrl.value = opened.objectUrl
    } else {
      content.value = opened.content
      if (opened.expiresAt) expiresAt.value = opened.expiresAt
    }
  } catch (caught) {
    error.value = classifyError(caught)
  } finally {
    opening.value = false
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const meta = await fetchTransferMeta(props.id)
    kind.value = meta.kind
    once.value = meta.once
    expiresAt.value = meta.expiresAt
    tick()
    if (countdownTimer === undefined) countdownTimer = window.setInterval(tick, 1000)
    if (meta.once) {
      /* one-time transfers wait for an explicit action before they are redeemed */
      loading.value = false
      return
    }
    await open()
  } catch (caught) {
    error.value = classifyError(caught)
  } finally {
    loading.value = false
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(content.value)
    copyFeedback.value = tr('Copied', '已复制')
  } catch {
    copyFeedback.value = tr('Copy failed', '复制失败')
  }
}

function goHome() {
  void router.push('/')
}

onMounted(load)

onBeforeUnmount(() => {
  stopTimers()
  releaseBlob()
})
</script>

<template>
  <section class="result-minimal">
    <template v-if="error">
      <h1>{{ tr('Nothing here.', '这里没有东西。') }}</h1>
      <p v-if="error === 'unavailable'" data-testid="error-unavailable" class="result-error">
        {{ tr('This transfer is no longer available. It may have expired or been deleted.', '这条投递已经不在了，可能已过期或已被删除。') }}
      </p>
      <p v-else-if="error === 'opened'" data-testid="error-opened" class="result-error">
        {{ tr('This one-time transfer has already been opened.', '这条一次性投递已经被打开过了。') }}
      </p>
      <p v-else-if="error === 'network'" data-testid="error-network" class="result-error">
        {{ tr('Network error. Check your connection and try again.', '网络错误，请检查连接后重试。') }}
      </p>
      <p v-else data-testid="error-unknown" class="result-error">
        {{ tr('Something went wrong.', '出错了。') }}
      </p>
      <div class="result-actions">
        <button v-if="error === 'network'" data-testid="retry" class="quiet-action" @click="load">
          {{ tr('Retry', '重试') }}
        </button>
        <button data-testid="home" class="quiet-action" @click="goHome">
          {{ tr('Create your own', '创建新的投递') }}
        </button>
      </div>
    </template>

    <template v-else>
      <p v-if="loading" class="result-loading">{{ tr('Loading…', '加载中…') }}</p>
      <template v-else>
        <h1>{{ tr('Received.', '已收到。') }}</h1>
        <div v-if="needsExplicitOpen" class="sealed">
          <div class="veil">
            <button data-testid="open-once" :disabled="opening" @click="open">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>
              {{ opening ? tr('Loading…', '加载中…') : tr('Open once', '点击查看') }}
            </button>
          </div>
          <p>{{ tr('This transfer can only be opened once.', '仅可查看一次，刷新或离开后无法再次打开。') }}</p>
          <span data-testid="countdown" class="countdown">{{ tr('Expires in', '剩余') }} {{ countdown }}</span>
        </div>
        <article v-else class="received-details" :class="{ revealed: once }">
          <img
            v-if="imageUrl"
            data-testid="image"
            class="result-image"
            :src="imageUrl"
            :alt="tr('Received image', '收到的图片')"
          />
          <pre v-else data-testid="content">{{ content }}</pre>
          <div class="result-meta">
            <span data-testid="countdown" class="countdown">{{ tr('Expires in', '剩余') }} {{ countdown }}</span>
          </div>
          <div class="result-actions">
            <a v-if="imageUrl" data-testid="save-image" class="quiet-action" :href="imageUrl" download>
              {{ tr('Save image', '保存图片') }}
            </a>
            <button v-else data-testid="copy" class="quiet-action" @click="copy">
              {{ tr('Copy', '复制') }}
            </button>
          </div>
          <span data-testid="copy-feedback" class="copy-feedback" role="status">{{ copyFeedback }}</span>
        </article>
        <button v-if="!needsExplicitOpen" class="new-transfer" @click="goHome">{{ tr('Create a new delivery', '创建新的投递') }} →</button>
      </template>
    </template>

  </section>
</template>
<style scoped>
.sealed{width:min(480px,100%);margin:20px auto;text-align:center;color:#526781;font-size:14px}
.veil{position:relative;isolation:isolate;overflow:hidden;display:grid;place-items:center;min-height:210px;background:linear-gradient(145deg,#f5faff,#e5eeff);border:1px solid #d4e3fa;border-radius:22px}
.veil:before{content:'';position:absolute;inset:30px 12%;background:repeating-linear-gradient(#819ec2 0 9px,transparent 9px 28px);filter:blur(6px);opacity:.5;z-index:-1}
.veil button{display:flex;align-items:center;gap:10px;padding:17px 32px;color:white;background:#145ed7;box-shadow:0 8px 24px #135ac533;border:none;border-radius:15px;font:600 18px system-ui;cursor:pointer}
.veil button:hover{background:#104eb5}.veil button:disabled{opacity:.7;cursor:wait}
@media(prefers-reduced-motion:no-preference){.revealed{animation:reveal .28s ease-out}@keyframes reveal{from{opacity:.25;filter:blur(6px)}}}
</style>
