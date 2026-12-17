<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ApiError,
  completeImageTransfer,
  createTextTransfer,
  initImageTransfer,
  resolvePickupCodeWithFallback,
} from '../services/transfers'
import { tr } from '../i18n'

const router = useRouter()
const content = ref('')
const draft = ref('')
const image = ref<File | null>(null)
const preview = ref('')
const once = ref(false)
const dragging = ref(false)
const creating = ref(false)
const sendError = ref('')
const pickupError = ref('')
const pickingUp = ref(false)
const codeDigits = ref(['', '', '', '', '', ''])
const codeInputs = ref<HTMLInputElement[]>([])
const pickupCode = computed(() => codeDigits.value.join(''))

function acceptImage(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    sendError.value = tr(
      'Only JPEG, PNG and WebP images under 10 MB are supported.',
      '仅支持 10 MB 以内的 JPEG、PNG 和 WebP 图片。',
    )
    return
  }
  if (!image.value) draft.value = content.value
  image.value = file
  preview.value = URL.createObjectURL(file)
  sendError.value = ''
}

function clearImage() {
  image.value = null
  preview.value = ''
  content.value = draft.value
  draft.value = ''
}

function chooseImage(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (file) acceptImage(file)
}

function onDrop(event: DragEvent) {
  dragging.value = false
  event.preventDefault()
  const file = event.dataTransfer?.files?.[0]
  if (file) acceptImage(file)
}

function onDragOver(event: DragEvent) {
  dragging.value = true
  event.preventDefault()
}

function pasteImage(event: ClipboardEvent) {
  const file = [...(event.clipboardData?.files ?? [])].find(item => item.type.startsWith('image/'))
  if (file) {
    event.preventDefault()
    acceptImage(file)
  }
}

function onComposerKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || (!event.ctrlKey && !event.metaKey)) return
  event.preventDefault()
  void createTransfer()
}

function onWindowKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (image.value) {
    clearImage()
    return
  }
  if (content.value) {
    content.value = ''
    draft.value = ''
  }
}

function onCodeInput(index: number, event: Event) {
  codeDigits.value[index] = (event.target as HTMLInputElement).value.replace(/[^a-zA-Z0-9]/g, '').slice(-1).toUpperCase()
  pickupError.value = ''
  if (pickupCode.value.length === 6) { void pickup(); return }
  if (codeDigits.value[index] && index < 5) nextTick(() => codeInputs.value[index + 1]?.focus())
}

function onCodeKeydown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !codeDigits.value[index] && index > 0) {
    nextTick(() => codeInputs.value[index - 1]?.focus())
  }
}

function onCodePaste(event: ClipboardEvent) {
  event.preventDefault()
  const code = (event.clipboardData?.getData('text') ?? '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()
  codeDigits.value = Array.from({ length: 6 }, (_, index) => code[index] ?? '')
  if (code.length === 6) {
    nextTick(() => codeInputs.value[5]?.focus())
    void pickup(code)
  }
}

async function pickup(code = pickupCode.value) {
  const value = code.trim().toUpperCase()
  if (pickingUp.value || value.length !== 6) return
  pickingUp.value = true
  pickupError.value = ''
  try {
    const resolved = await resolvePickupCodeWithFallback(value)
    sessionStorage.setItem(`pastehub:transfer-kind:${resolved.id}`, resolved.kind)
    await router.push(`/t/${resolved.id}`)
  } catch (error) {
    pickupError.value =
      error instanceof ApiError && error.status === 404
        ? tr('Code is invalid or expired.', '取件码无效或已过期。')
        : tr('Could not pick up. Try again.', '取件失败，请重试。')
  } finally {
    pickingUp.value = false
  }
}

async function createTransfer() {
  if (!image.value && !content.value.trim()) {
    sendError.value = tr('Paste something first.', '先粘贴点内容。')
    return
  }
  creating.value = true
  sendError.value = ''
  try {
    if (image.value) {
      const init = await initImageTransfer(image.value.type, image.value.size, once.value)
      const upload = await fetch(init.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': image.value.type },
        body: image.value,
      })
      if (!upload.ok) throw new Error('UPLOAD_FAILED')
      const transfer = await completeImageTransfer(init.id, init.uploadToken)
      sessionStorage.setItem(`pastehub:transfer:${transfer.id}`, JSON.stringify({ ...transfer, once: once.value }))
      sessionStorage.setItem(`pastehub:transfer-kind:${transfer.id}`, 'image')
      await router.push(`/created/${transfer.id}`)
    } else {
      const transfer = await createTextTransfer(content.value, once.value)
      sessionStorage.setItem(`pastehub:transfer:${transfer.id}`, JSON.stringify({ ...transfer, once: once.value }))
      sessionStorage.setItem(`pastehub:transfer-kind:${transfer.id}`, 'text')
      await router.push(`/created/${transfer.id}`)
    }
  } catch {
    sendError.value = tr('Could not send. Try again.', '发送失败，请重试。')
  } finally {
    creating.value = false
  }
}

onMounted(() => window.addEventListener('keydown', onWindowKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onWindowKeydown))
</script>

<template>
  <section class="minimal-demo" aria-labelledby="page-title">
    <h1 id="page-title">
      <span>{{ tr('Copy here.', '随处复制，') }}</span><em>{{ tr('Paste anywhere.', '随处粘贴。') }}</em>
    </h1>
    <p class="hero-caption">{{ tr('No sign-up. No installation. Gone in 10 minutes.', '无需登录，无需安装，10 分钟后自动过期。') }}</p>

    <form
      class="demo-composer" :class="{ dragging }" @dragleave="dragging=false"
      @submit.prevent="createTransfer"
      @paste="pasteImage"
      @drop="onDrop"
      @dragover="onDragOver"
    >
      <textarea
        v-if="!image"
        v-model="content"
        maxlength="10000"
        :placeholder="tr('Paste text, or paste an image', '粘贴文本，或者粘贴图片')"
        :aria-label="tr('Content to send', '要发送的内容')"
        :disabled="creating"
        @keydown="onComposerKeydown"
      />
      <div v-else class="demo-image-state">
        <img :src="preview" :alt="tr('Image to send', '要发送的图片')" />
        <strong>{{ image.name }}</strong>
        <button type="button" @click="clearImage">{{ tr('Remove', '移除') }}</button>
      </div>
      <div v-if="!image" class="counter">{{ content.length }} / 10000</div>
      <div class="demo-composer-bar">
        <label class="demo-file-button"><svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 17l6-6 4 4 3-3 5 5M16 7v1"/></svg>
          {{ tr('Image', '图片') }}
          <input type="file" accept="image/jpeg,image/png,image/webp" class="file-input" @change="chooseImage" />
        </label>
        <label class="demo-once">
          <input type="checkbox" v-model="once" />
          <span>{{ tr('One-time view', '仅可查看一次') }}</span>
        </label>
        <button :class="{ ready: image || content.trim() }" type="submit" :disabled="creating">
          {{ creating ? tr('Sending…', '发送中…') : tr('Send', '发送') }} <svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg>
        </button>
      </div>
    </form>
    <p v-if="sendError" class="form-error" role="alert">{{ sendError }}</p>

    <div class="divider">{{ tr('or','或') }}</div>
    <form class="demo-pickup" @submit.prevent="pickup()">
      <label>{{ tr('Pick up with code', '用取件码取件') }}</label>
      <div class="demo-code-boxes" @paste="onCodePaste">
        <input
          v-for="(_, index) in codeDigits"
          :key="index"
          :ref="element => { if (element) codeInputs[index] = element as HTMLInputElement }"
          :value="codeDigits[index]"
          :readonly="pickingUp" :class="{ filled: codeDigits[index] }" inputmode="text" autocomplete="off"
          maxlength="1"
          :aria-label="`${tr('Code digit','取件码第')} ${index + 1}`"
          @input="onCodeInput(index, $event)"
          @keydown="onCodeKeydown(index, $event)"
        />
      </div>
      <button :disabled="pickupCode.length !== 6 || pickingUp">
        {{ pickingUp ? tr('Opening…', '打开中…') : tr('Pick up', '取件') }}
      </button>
      <p v-if="pickupError" class="form-error" role="alert">{{ pickupError }}</p>
    </form>
  </section>
</template>
