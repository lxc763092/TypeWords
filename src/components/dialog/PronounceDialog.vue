<script setup lang="ts">
import { ref, watch, onUnmounted, nextTick } from "vue"
import { Word } from "@/types.ts"
import { usePronunciation } from "@/hooks/usePronunciation.ts"
import { useBaseStore } from "@/stores/base.ts"
import { useRuntimeStore } from "@/stores/runtime.ts"
import { usePlayWordAudio } from "@/hooks/sound.ts"
import BaseButton from "@/components/BaseButton.vue"
import { ElMessage } from "element-plus"

interface IProps {
  modelValue: boolean
  word: Word
}

const props = withDefaults(defineProps<IProps>(), {
  modelValue: false,
  word: () => ({ name: '', trans: [], usphone: '', ukphone: '' } as Word),
})

const emit = defineEmits<{
  'update:modelValue': [val: boolean]
}>()

const store = useBaseStore()
const runtimeStore = useRuntimeStore()
const playWordAudio = usePlayWordAudio()

const { isSupported, isListening, setLang, start, stop, score, interimTranscript, finalTranscript } = usePronunciation()

const visible = ref(props.modelValue)
const listening = ref(false)
const recognized = ref('')
const interim = ref('')
const result = ref<{ score: number; recognized: string; expected: string; matched: boolean; feedback: string } | null>(null)
const showResult = ref(false)

watch(() => props.modelValue, (v) => {
  visible.value = v
  if (v) {
    open()
  } else {
    close()
  }
})

function open() {
  result.value = null
  showResult.value = false
  recognized.value = ''
  interim.value = ''
  // 决定识别语言：拼音/中文用 zh-CN，英文字母/英文单词用 en-US
  const lang = store.currentDict.language === 'zh' ? 'zh-CN' : 'en-US'
  setLang(lang)
  // 先播放参考发音，再开始识别
  playWordAudio(props.word.name)
  nextTick(() => {
    start().then((text) => {
      recognized.value = text
      finishScoring()
    }).catch((e) => {
      if (!isSupported) {
        ElMessage.warning('当前浏览器不支持语音识别，可先听参考发音自行对比。')
      } else {
        ElMessage.warning('语音识别未能获取结果，请重试。')
      }
    })
  })
}

function close() {
  stop()
  listening.value = false
  result.value = null
  showResult.value = false
}

async function finishScoring() {
  const expected = props.word.name
  result.value = score(recognized.value, expected)
  showResult.value = true
}

function restart() {
  result.value = null
  showResult.value = false
  recognized.value = ''
  interim.value = ''
  open()
}

function onClose() {
  close()
  emit('update:modelValue', false)
}

onUnmounted(() => {
  stop()
})
</script>

<template>
  <teleport to="body">
    <div v-if="visible" class="pronounce-overlay" @click.self="onClose">
      <div class="pronounce-card">
        <div class="pronounce-header">
          <div class="title">发音练习</div>
          <div class="close" @click="onClose">✕</div>
        </div>

        <div class="pronounce-body">
          <div class="word">
            {{ word.name }}
          </div>
          <div class="phonetic" v-if="word.usphone">[{{ word.usphone }}]</div>
          <div class="phonetic" v-if="word.ukphone">[{{ word.ukphone }}]</div>
          <div class="trans">
            <span v-for="(v, i) in word.trans" :key="i">{{ v }}<span v-if="i < word.trans.length - 1">；</span></span>
          </div>

          <div class="controls">
            <BaseButton @click="playWordAudio(word.name)">听参考发音</BaseButton>
            <BaseButton
              :class="{ listening }"
              @click="listening ? stop() : start().then(t => { recognized = t; finishScoring() })"
            >
              {{ listening ? '停止识别' : '开始说话' }}
            </BaseButton>
          </div>

          <div v-if="isListening()" class="listening">
            <span class="dot"></span>
            正在聆听……
            <div class="interim" v-if="interim">{{ interim }}</div>
          </div>

          <div v-if="recognized && !showResult" class="recognized">
            识别：{{ recognized }}
          </div>

          <div v-if="showResult && result" class="result">
            <div class="score" :class="scoreTone">{{ result.score }}分</div>
            <div class="feedback">{{ result.feedback }}</div>
            <div class="compare">
              <div>你说：{{ result.recognized || '(无)' }}</div>
              <div>标准：{{ result.expected }}</div>
            </div>
            <BaseButton @click="restart">重新练习</BaseButton>
          </div>

          <div v-if="!isSupported && visible" class="nosupport">
            提示：当前浏览器不支持 Web Speech API 语音识别，评分功能不可用，但可播放参考发音。
          </div>
        </div>
      </div>
    </div>
  </teleport>
</template>

<style scoped lang="scss">
.pronounce-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  backdrop-filter: blur(4px);
}

.pronounce-card {
  width: min(90vw, 420px);
  background: var(--color-bg-body);
  border-radius: 16rem;
  padding: 24rem;
  box-shadow: 0 20rem 60rem rgba(0,0,0,0.2);
  animation: slideUp 0.25s ease-out;
}

.pronounce-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rem;
}

.title {
  font-size: 22rem;
  font-weight: 600;
}

.close {
  font-size: 24rem;
  cursor: pointer;
  color: var(--color-font-2);
}

.pronounce-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14rem;
}

.word {
  font-size: 64rem;
  font-weight: 700;
  font-family: var(--word-font-family);
  color: var(--color-font-1);
}

.phonetic {
  font-size: 18rem;
  color: var(--color-font-2);
  font-family: var(--word-font-family);
}

.trans {
  font-size: 16rem;
  color: var(--color-font-2);
  text-align: center;
  line-height: 1.6;
}

.controls {
  display: flex;
  gap: 12rem;
  margin-top: 10rem;
}

.listening {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rem;
  color: var(--color-brand);
  font-size: 16rem;
}

.dot {
  width: 8rem;
  height: 8rem;
  background: var(--color-brand);
  border-radius: 50%;
  animation: pulse 1.2s infinite;
}

.interim {
  font-size: 20rem;
  color: var(--color-font-1);
  margin-top: 6rem;
}

.recognized {
  font-size: 18rem;
  color: var(--color-font-2);
  margin-top: 8rem;
}

.result {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rem;
  text-align: center;
  padding: 16rem;
  background: var(--color-bg-item);
  border-radius: 12rem;
  width: 100%;
}

.score {
  font-size: 56rem;
  font-weight: 800;
}

.score.good { color: var(--color-success); }
.score.warn { color: var(--color-warning); }
.score.bad { color: var(--color-danger); }

.feedback {
  font-size: 16rem;
  color: var(--color-font-1);
}

.compare {
  display: flex;
  flex-direction: column;
  gap: 4rem;
  font-size: 15rem;
  color: var(--color-font-2);
  margin-top: 6rem;
}

.nosupport {
  font-size: 14rem;
  color: var(--color-font-3);
  margin-top: 10rem;
  text-align: center;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20rem); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.15); }
}
</style>
