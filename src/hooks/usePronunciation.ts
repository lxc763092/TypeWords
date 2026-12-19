/**
 * 发音练习：Web Speech API 语音识别 + 发音评分
 *
 * 支持平台：Chrome / Edge（Android 桌面/手机）、大多数现代浏览器。
 * 若浏览器不支持 SpeechRecognition，则降级为仅播放参考发音（无评分）。
 *
 * 评分逻辑：
 *   - 识别文本与期望文本完全匹配：100 分
 *   - 否则按 Levenshtein 编辑距离换算百分比，并对长度差异做惩罚
 */

interface PronounceResult {
  score: number        // 0-100
  recognized: string   // 识别出的文字
  expected: string     // 期望的文字
  matched: boolean     // 是否完全匹配
  feedback: string     // 反馈语
}

function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
      }
    }
  }
  return dp[m][n]
}

function scorePronunciation(recognized: string, expected: string): PronounceResult {
  const r = recognized.trim().toLowerCase()
  const e = expected.trim().toLowerCase()
  const matched = r === e
  let score = 0
  let feedback = ''

  if (matched) {
    score = 100
    feedback = '完美！发音准确。'
  } else if (!r) {
    score = 0
    feedback = '未识别到发音，请尝试大声朗读。'
  } else {
    const dist = levenshtein(r, e)
    const maxLen = Math.max(r.length, e.length)
    const raw = maxLen === 0 ? 100 : Math.round((1 - dist / maxLen) * 100)
    // 长度差异越大，分数越低（惩罚漏读/多读）
    const lenPenalty = Math.round(Math.abs(r.length - e.length) / Math.max(1, e.length) * 20)
    score = Math.max(0, Math.min(100, raw - lenPenalty))

    if (score >= 80) feedback = '非常接近，再读一遍可得满分。'
    else if (score >= 60) feedback = '基本正确，注意发音细节。'
    else if (score >= 40) feedback = '部分正确，建议多听参考发音再跟读。'
    else feedback = '偏差较大，请参考标准发音后再试。'
  }

  return { score, recognized: r, expected: e, matched, feedback }
}

export function usePronunciation() {
  const SpeechRecognition =
    window.SpeechRecognition || (window as any).webkitSpeechRecognition
  const isSupported = !!SpeechRecognition

  let recognition: any = null
  let isListening = false
  let finalTranscript = ''
  let interimTranscript = ''

  if (isSupported) {
    recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    // 优先中文，其次英文；无法确切知道用户当前练习哪种语言，由调用方通过 setLang 切换
    recognition.lang = 'zh-CN'

    recognition.onresult = (event: any) => {
      let interim = ''
      let final = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          final += transcript
        } else {
          interim += transcript
        }
      }
      finalTranscript = final
      interimTranscript = interim
    }

    recognition.onend = () => {
      isListening = false
    }

    recognition.onerror = (event: any) => {
      console.warn('SpeechRecognition error', event.error)
      isListening = false
    }
  }

  function setLang(lang: string) {
    if (recognition) recognition.lang = lang
  }

  function start(): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!isSupported) {
        reject(new Error('浏览器不支持语音识别'))
        return
      }
      if (isListening) {
        resolve(finalTranscript || interimTranscript)
        return
      }
      finalTranscript = ''
      interimTranscript = ''
      isListening = true
      recognition.onend = () => {
        isListening = false
        resolve(finalTranscript || interimTranscript)
      }
      recognition.onerror = (event: any) => {
        isListening = false
        reject(new Error(event.error || '语音识别错误'))
      }
      try {
        recognition.start()
      } catch (e: any) {
        isListening = false
        reject(e)
      }
    })
  }

  function stop() {
    if (recognition && isListening) {
      recognition.stop()
      isListening = false
    }
  }

  function score(recognized: string, expected: string): PronounceResult {
    return scorePronunciation(recognized, expected)
  }

  return {
    isSupported,
    isListening: () => isListening,
    setLang,
    start,
    stop,
    score,
    interimTranscript: () => interimTranscript,
    finalTranscript: () => finalTranscript,
  }
}
