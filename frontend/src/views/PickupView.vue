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
        <article class="received-details">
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
          <span data-testid="copy-feedback" class="copy-feedback">{{ copyFeedback }}</span>
        </article>
      </template>
    </template>

    <div v-if="needsExplicitOpen" class="result-actions">
      <button data-testid="open-once" :disabled="opening" class="quiet-action" @click="open">
        {{ tr('Open once', '打开一次') }}
      </button>
    </div>
    <p v-if="needsExplicitOpen" class="result-loading">
      {{ tr('This transfer can only be opened once.', '这条投递只能打开一次。') }}
    </p>
  </section>
</template>
