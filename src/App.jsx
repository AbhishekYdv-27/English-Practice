import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowLeft, ArrowRight, AudioLines, Award, BookOpen, Check, CheckCircle2,
  ChevronRight, CircleHelp, Clock3, Headphones, LockKeyhole, Mic, MicOff, Play,
  ShieldCheck, Volume2, X,
} from 'lucide-react'
import mockTest1 from './data/mockTest1'
import mockTest2 from './data/mockTest2'
import mockTest3 from './data/mockTest3'
import mockTest4 from './data/mockTest4'
import mockTest5 from './data/mockTest5'
import mockTest6 from './data/mockTest6'
import mockTest7 from './data/mockTest7'
import mockTest8 from './data/mockTest8'
import './App.css'

const TESTS = [mockTest1, mockTest2, mockTest3, mockTest4, mockTest5, mockTest6, mockTest7, mockTest8]
const MODULES = [
  { id: 1, key: 'situational', title: 'Situational Awareness', detail: '6 questions · 25 sec each', icon: Activity },
  { id: 2, key: 'readingComprehension', title: 'Reading Comprehension', detail: '1 business passage · 4 questions', icon: BookOpen },
  { id: 3, key: 'listeningComprehension', title: 'Listening Comprehension', detail: '1 audio clip · 4 questions', icon: Headphones },
  { id: 4, key: 'spokenPrompts', title: 'Spoken Communication', detail: '2 workplace prompts · timed speaking', icon: Mic },
  { id: 5, key: 'grammar', title: 'Grammar & Sentence Correction', detail: '10 questions · progressive difficulty', icon: AudioLines },
]
const STORAGE_KEY = 'capgemini-exceller-progress-v4'

function readProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
  } catch {
    return {}
  }
}

function normalizeWords(text) {
  return text.toLowerCase().replace(/[^\w\s']/g, ' ').split(/\s+/).filter(Boolean)
}

function wordMatchScore(expected, actual) {
  const expectedWords = normalizeWords(expected)
  const actualWords = normalizeWords(actual)
  if (!expectedWords.length || !actualWords.length) return 0
  const previous = new Array(actualWords.length + 1).fill(0)
  for (const word of expectedWords) {
    let diagonal = 0
    for (let j = 1; j <= actualWords.length; j += 1) {
      const old = previous[j]
      previous[j] = word === actualWords[j - 1]
        ? diagonal + 1
        : Math.max(previous[j], previous[j - 1])
      diagonal = old
    }
  }
  return Math.round((previous[actualWords.length] / expectedWords.length) * 100)
}

function getQuestionCount(data, moduleId) {
  if (moduleId === 2 || moduleId === 3) return data[MODULES[moduleId - 1].key].questions.length
  return data[MODULES[moduleId - 1].key].length
}

function getDuration(moduleId, phase = 'ready', data, index = 0) {
  if (moduleId === 1) return 25
  if (moduleId === 2) return 45
  if (moduleId === 3) return 30
  if (moduleId === 4) {
    const prompt = data.spokenPrompts[index]
    return phase === 'prep' ? prompt.preparationSeconds : prompt.speakingSeconds
  }
  return 20
}

function getQuestion(data, moduleId, index) {
  if (moduleId === 2 || moduleId === 3) return data[MODULES[moduleId - 1].key].questions[index]
  if (moduleId === 4) return data.spokenPrompts[index].prompt
  return data[MODULES[moduleId - 1].key][index]
}

function isMcqModule(moduleId) {
  return moduleId === 1 || moduleId === 2 || moduleId === 3 || moduleId === 5
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function getCurrentUserAgent() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

function App() {
  const [progress, setProgress] = useState(readProgress)
  const [pendingTest, setPendingTest] = useState(null)
  const [modeDialog, setModeDialog] = useState(null)
  const [hardwareOpen, setHardwareOpen] = useState(false)
  const [micStatus, setMicStatus] = useState('not-tested')
  const [speakerStatus, setSpeakerStatus] = useState('not-tested')
  const [session, setSession] = useState(null)
  const [scorecard, setScorecard] = useState(null)
  const [notice, setNotice] = useState('')
  const recognitionRef = useRef(null)
  const lastSpeechAtRef = useRef(0)
  const lockRef = useRef(false)
  const timerExpiredRef = useRef(null)
  const autoRecordTimerRef = useRef(null)
  const speechContextRef = useRef(null)
  speechContextRef.current = session ? `${session.module}:${session.index}:${session.answered}` : null

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  }, [progress])

  const stopRecognitionSafely = useCallback((recognition = recognitionRef.current, reportError = true) => {
    if (!recognition) return
    if (recognitionRef.current === recognition) recognitionRef.current = null
    try {
      recognition.stop()
    } catch (error) {
      if (reportError) {
        setNotice(`Microphone cleanup issue: ${error.message || 'recording could not stop cleanly'}. You can still continue or use text input.`)
      }
    }
  }, [])

  const cancelSpeechSafely = useCallback((reportError = true) => {
    try {
      window.speechSynthesis?.cancel()
    } catch (error) {
      if (reportError) setNotice(`Audio cleanup issue: ${error.message || 'playback could not stop cleanly'}. You can continue using the on-screen controls.`)
    }
  }, [])

  useEffect(() => () => {
    stopRecognitionSafely(recognitionRef.current, false)
    cancelSpeechSafely(false)
    window.clearTimeout(autoRecordTimerRef.current)
    autoRecordTimerRef.current = null
  }, [session?.module, session?.index, session?.answered, stopRecognitionSafely, cancelSpeechSafely])

  useEffect(() => {
    if (!session || session.answered || session.module !== 4) return
    try {
      if (!getCurrentUserAgent()) {
        setSession((current) => current && ({ ...current, fallback: true }))
        setNotice('Speech recognition is unavailable in this browser. Text input is active; you can still submit and continue.')
      }
    } catch (error) {
      setSession((current) => current && ({ ...current, fallback: true }))
      setNotice(`Speech recognition is unavailable${error.message ? `: ${error.message}` : ''}. Text input is active; you can still submit and continue.`)
    }
  }, [session?.module, session?.index, session?.answered])

  const currentQuestion = useMemo(() => {
    if (!session) return null
    return getQuestion(session.data, session.module, session.index)
  }, [session])

  const transcriptWords = useMemo(
    () => normalizeWords(session?.transcript || '').length,
    [session?.transcript],
  )

  const speakText = useCallback((text) => {
    if (!('speechSynthesis' in window)) {
      setNotice('Audio playback is unavailable. Tap “Show audio text” to continue with the sentence on screen.')
      return false
    }
    try {
      cancelSpeechSafely(false)
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'en-US'
      utterance.rate = 0.92
      utterance.onerror = (event) => {
        if (event.error !== 'canceled' && event.error !== 'interrupted') {
          setNotice('Audio did not play. Tap “Play / Replay Audio” or reveal the sentence to continue.')
        }
      }
      window.speechSynthesis.speak(utterance)
      return true
    } catch (error) {
      setNotice(`Audio playback failed: ${error.message || 'this browser blocked speech'}. Tap “Show audio text” to continue.`)
      return false
    }
  }, [cancelSpeechSafely])

  useEffect(() => {
    if (!session || session.answered || session.module !== 3) return undefined
    const timer = window.setTimeout(() => speakText(session.data.listeningComprehension.transcript), 350)
    return () => {
      window.clearTimeout(timer)
    }
  }, [session?.module, session?.data, speakText])

  const beginListening = useCallback(() => {
    const speechContext = speechContextRef.current
    let SpeechRecognition
    try {
      SpeechRecognition = getCurrentUserAgent()
    } catch (error) {
      setNotice(`Speech recognition is unavailable: ${error.message || 'the microphone could not be initialized'}. Text input is active.`)
      setSession((current) => current && ({ ...current, fallback: true, listening: false }))
      return
    }
    if (!SpeechRecognition) {
      setNotice('Speech recognition is not supported in this browser. Text input is active; you can still submit and continue.')
      setSession((current) => current && ({ ...current, fallback: true, listening: false }))
      return
    }
    let recognition
    let heardSpeech = false
    try {
      stopRecognitionSafely()
      recognition = new SpeechRecognition()
      recognition.lang = 'en-US'
      recognition.continuous = true
      recognition.interimResults = true
      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition || speechContextRef.current !== speechContext) return
        let transcript = ''
        for (let index = 0; index < event.results.length; index += 1) {
          transcript += `${event.results[index][0].transcript} `
        }
        if (transcript.trim()) heardSpeech = true
        const now = Date.now()
        if (lastSpeechAtRef.current && now - lastSpeechAtRef.current > 1500) {
          setSession((current) => current && ({ ...current, pauseCount: current.pauseCount + 1 }))
        }
        lastSpeechAtRef.current = now
        setSession((current) => current && ({ ...current, transcript: transcript.trim(), listening: true }))
      }
      recognition.onerror = (event) => {
        if (recognitionRef.current !== recognition || speechContextRef.current !== speechContext) return
        recognitionRef.current = null
        try {
          recognition.stop()
        } catch {
          // The recognition service may already have stopped after its error.
        }
        setSession((current) => current && ({ ...current, listening: false, fallback: true }))
        setNotice(`Speech recognition stopped${event.error ? ` (${event.error})` : ''}. Text input is active; submit remains available.`)
      }
      recognition.onend = () => {
        if (recognitionRef.current !== recognition || speechContextRef.current !== speechContext) return
        recognitionRef.current = null
        setSession((current) => current && ({ ...current, listening: false, ...(!heardSpeech ? { fallback: true } : {}) }))
        if (!heardSpeech) setNotice('No speech was captured. Text input is active; you can type an answer or submit an empty response.')
      }
      recognitionRef.current = recognition
      lastSpeechAtRef.current = 0
      setSession((current) => current && ({ ...current, listening: true, fallback: false }))
      recognition.start()
    } catch (error) {
      if (recognition && recognitionRef.current === recognition) stopRecognitionSafely(recognition, false)
      setNotice(`Could not start speech recognition${error.message ? `: ${error.message}` : ''}. Text input is active; you can still submit and continue.`)
      setSession((current) => current && ({ ...current, listening: false, fallback: true }))
    }
  }, [stopRecognitionSafely])

  const stopListening = useCallback(() => {
    stopRecognitionSafely()
    setSession((current) => current && ({ ...current, listening: false }))
  }, [stopRecognitionSafely])

  const makeRecord = useCallback((transcript = session.transcript) => {
    const item = currentQuestion
    const isMcq = isMcqModule(session.module)
    const expected = isMcq ? item.options[item.correctIndex] : item
    const response = isMcq
      ? (session.selectedOption === null ? '(No option selected)' : item.options[session.selectedOption])
      : transcript.trim() || '(No response recorded)'
    const score = isMcq
      ? (session.selectedOption === item.correctIndex ? 100 : 0)
      : Math.min(100, Math.round((normalizeWords(transcript).length / 90) * 100))
    const elapsedSpeaking = Math.max(1, (session.speakingSeconds || 1) - session.seconds)
    const wordCount = isMcq ? 0 : normalizeWords(transcript).length
    return {
      module: session.module,
      question: session.index + 1,
      questionPrompt: isMcq ? item.question : null,
      expected,
      response,
      explanation: isMcq ? item.explanation : null,
      context: session.module === 2
        ? session.data.readingComprehension.passage
        : session.module === 3 ? session.data.listeningComprehension.transcript : null,
      score,
      wordCount,
      wpm: session.module === 4 ? Math.round((wordCount / elapsedSpeaking) * 60) : null,
      fillers: session.module === 4 ? (transcript.match(/\b(um|uh|like|basically)\b/gi) || []).length : 0,
    }
  }, [currentQuestion, session])

  const submitAnswer = useCallback((transcriptOverride) => {
    if (!session || session.answered || lockRef.current) return
    lockRef.current = true
    stopListening()
    const transcript = transcriptOverride ?? session.transcript
    const record = makeRecord(transcript)
    setSession((current) => current && ({
      ...current,
      records: [...current.records.filter((item) => item.module !== record.module || item.question !== record.question), { ...record, response: current.module === 4 ? transcript.trim() || '(No response recorded)' : record.response }],
      answered: true,
      currentScore: record.score,
      transcript,
    }))
    lockRef.current = false
  }, [makeRecord, session, stopListening])

  const finishAssessment = useCallback((records, data, mode) => {
    const average = records.length
      ? Math.round(records.reduce((total, record) => total + record.score, 0) / records.length)
      : 0
    const complete = [1, 2, 3, 4, 5].every((id) =>
      records.filter((record) => record.module === id).length === getQuestionCount(data, id))
    const detail = {
      testId: data.id,
      title: data.title,
      difficulty: data.difficulty,
      mode,
      score: average,
      passed: average >= 65,
      complete,
      records,
      date: new Date().toISOString(),
    }
    setScorecard(detail)
    setSession(null)
    setProgress((current) => {
      const previous = current[data.id] || {}
      return {
        ...current,
        [data.id]: {
          completed: previous.completed || complete,
          bestScore: Math.max(previous.bestScore || 0, average),
          latestResult: detail,
        },
      }
    })
  }, [])

  const continueSession = useCallback(() => {
    if (!session?.answered) return
    const lastQuestion = session.index + 1 >= getQuestionCount(session.data, session.module)
    if (!lastQuestion) {
      const phase = session.module === 4 ? 'prep' : 'ready'
      setSession((current) => ({
        ...current,
        index: current.index + 1,
        phase,
        seconds: getDuration(current.module, phase, current.data, current.index + 1),
        answered: false,
        transcript: '',
        selectedOption: null,
        pauseCount: 0,
        showAudioText: false,
      }))
      return
    }
    if (session.module === 5 || session.mode === 'practice') {
      finishAssessment(session.records, session.data, session.mode)
      return
    }
    const nextModule = session.module + 1
    const phase = nextModule === 4 ? 'prep' : 'ready'
    setSession((current) => ({
      ...current,
      module: nextModule,
      index: 0,
      phase,
      seconds: getDuration(nextModule, phase, current.data, 0),
      answered: false,
      transcript: '',
      selectedOption: null,
      pauseCount: 0,
      showAudioText: false,
    }))
  }, [finishAssessment, session])

  const onTimerExpired = useCallback(() => {
    if (!session || session.answered) return
    if (session.module === 4 && session.phase === 'prep') {
      const speakingSeconds = session.data.spokenPrompts[session.index].speakingSeconds
      setSession((current) => current && ({ ...current, phase: 'speaking', seconds: speakingSeconds, speakingSeconds, transcript: '' }))
      window.clearTimeout(autoRecordTimerRef.current)
      autoRecordTimerRef.current = window.setTimeout(() => {
        autoRecordTimerRef.current = null
        beginListening()
      }, 250)
      return
    }
    submitAnswer()
  }, [beginListening, session, submitAnswer])
  timerExpiredRef.current = onTimerExpired

  useEffect(() => {
    if (!session || session.answered) return undefined
    if (session.seconds <= 0) {
      timerExpiredRef.current?.()
      return undefined
    }
    const timer = window.setTimeout(() => {
      setSession((current) => current && ({ ...current, seconds: Math.max(0, current.seconds - 1) }))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [session?.seconds, session?.answered])

  const openTest = (test) => {
    setPendingTest(test)
    setModeDialog(test)
  }

  const chooseMode = (mode) => {
    setModeDialog(null)
    setPendingTest({ ...pendingTest, mode })
    setMicStatus('not-tested')
    setSpeakerStatus('not-tested')
    setHardwareOpen(true)
  }

  const startAssessment = () => {
    if (!pendingTest) return
    setSession({
      data: pendingTest,
      mode: pendingTest.mode,
      module: 1,
      index: 0,
      phase: 'ready',
      seconds: getDuration(1, 'ready', pendingTest, 0),
      records: [],
      transcript: '',
      selectedOption: null,
      pauseCount: 0,
      fallback: false,
      listening: false,
      answered: false,
      showAudioText: false,
    })
    setHardwareOpen(false)
    setPendingTest(null)
    setNotice('')
    setScorecard(null)
  }

  const testSpeaker = () => {
    if (!('speechSynthesis' in window)) {
      setSpeakerStatus('failed')
      setNotice('Audio playback is unavailable in this browser. You can still use text input and reveal audio sentences.')
      return
    }
    setSpeakerStatus('passed')
    speakText('Speaker check. Your audio is working. You are ready to begin.')
  }

  const testMicrophone = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicStatus('failed')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((track) => track.stop())
      setMicStatus('passed')
    } catch {
      setMicStatus('failed')
    }
  }

  const selectModule = (id) => {
    if (!session || session.mode === 'exam') return
    stopListening()
    cancelSpeechSafely()
    const phase = id === 4 ? 'prep' : 'ready'
    setSession((current) => ({
      ...current,
      module: id,
      index: 0,
      phase,
      seconds: getDuration(id, phase, session.data, 0),
      transcript: '',
      selectedOption: null,
      pauseCount: 0,
      answered: false,
      showAudioText: false,
    }))
  }

  const replayAudio = () => {
    if (!session) return
    speakText(session.data.listeningComprehension.transcript)
  }

  const toggleAudioText = () => {
    setSession((current) => current && ({ ...current, showAudioText: !current.showAudioText }))
  }

  if (session) {
    return (
      <Assessment
        session={session}
        currentQuestion={currentQuestion}
        notice={notice}
        transcriptWords={transcriptWords}
        onBack={() => {
          stopListening()
          cancelSpeechSafely()
          setSession(null)
        }}
        onSelectModule={selectModule}
        onStartRecording={beginListening}
        onStopRecording={stopListening}
        onSubmit={submitAnswer}
        onContinue={continueSession}
        onTranscript={(transcript) => setSession((current) => current && ({ ...current, transcript }))}
        onFallback={(fallback) => setSession((current) => current && ({ ...current, fallback }))}
        onSelectOption={(selectedOption) => setSession((current) => current && ({ ...current, selectedOption }))}
        onReplay={replayAudio}
        onToggleAudioText={toggleAudioText}
      />
    )
  }

  if (scorecard) return <Scorecard detail={scorecard} onDashboard={() => setScorecard(null)} />

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark">C</span>
          <span><strong>Capgemini</strong><small>EXCELLER ENGLISH SIMULATOR</small></span>
        </a>
        <div className="topbar-right">
          <span className="local-pill"><span /> Local practice mode</span>
          <button className="icon-button help-button" aria-label="About this simulator" onClick={() => setNotice('Practice simulator using browser speech APIs. Your progress is saved only in this browser.')}><CircleHelp size={18} /></button>
        </div>
      </header>

      <section className="dashboard-hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> ENGLISH COMMUNICATION ASSESSMENT</div>
          <h1>Speak with confidence.<br /><span>Perform at your best.</span></h1>
          <p>Prepare for the Capgemini Exceller English Communication assessment with five focused modules and progressive mock tests.</p>
          <div className="hero-meta">
            <span><CheckCircle2 size={16} /> 8 progressive mock tests</span>
            <span><Clock3 size={16} /> 26 scored items each</span>
            <span><ShieldCheck size={16} /> Private & saved locally</span>
          </div>
        </div>
        <div className="hero-illustration" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="hero-disc"><AudioLines size={57} strokeWidth={1.4} /></div>
          <span className="float-card float-card-top"><Mic size={16} /> Speaking</span>
          <span className="float-card float-card-bottom"><Award size={16} /> Ready to excel</span>
          <span className="hero-dot dot-one" /><span className="hero-dot dot-two" />
        </div>
      </section>

      <section className="overview-row">
        <div className="section-heading">
          <div><h2>Your practice path</h2><p>Choose a mock test to continue your preparation.</p></div>
          <div className="progress-summary">
            <div className="progress-summary-label"><span>OVERALL PROGRESS</span><strong>{Object.values(progress).filter((item) => item.completed).length}<small> / 8</small></strong></div>
            <div className="progress-track"><span style={{ width: `${Object.values(progress).filter((item) => item.completed).length * 12.5}%` }} /></div>
          </div>
        </div>
        {notice && <div className="notice-banner"><CircleHelp size={17} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><X size={15} /></button></div>}
        <div className="test-grid">
          {TESTS.map((test) => {
            const result = progress[test.id]
            const badgeClass = test.difficulty === 100 ? 'badge-hard' : test.difficulty === 80 ? 'badge-advanced' : test.difficulty === 60 ? 'badge-mid' : 'badge-warm'
            return (
              <article className={`test-card ${result?.completed ? 'test-complete' : ''}`} key={test.id}>
                <div className="card-topline"><span className={`difficulty-badge ${badgeClass}`}>{test.difficulty}% difficulty</span>
                  {result?.completed ? <span className="done-tag"><Check size={13} /> Completed</span> : <span className="test-number">MOCK {String(test.id).padStart(2, '0')}</span>}
                </div>
                <h3>{test.title}</h3>
                <p className="test-level">{test.level}</p>
                <div className="card-modules"><span><BookOpen size={14} /> 5 modules</span><span><Clock3 size={14} /> 26 items</span></div>
                <div className="card-footer">
                  <span className="best-score">{result?.bestScore ? <>Best <strong>{result.bestScore}%</strong></> : 'Not started'}</span>
                  <button className="card-start" onClick={() => openTest(test)} aria-label={`Start ${test.title}`}>{result?.completed ? 'Practice again' : 'Start test'} <ArrowRight size={15} /></button>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <footer className="dashboard-footer"><span>CAPGEMINI EXCELLER · ENGLISH COMMUNICATION SIMULATOR</span><span>Independent practice tool · Not an official Capgemini product</span></footer>

      {modeDialog && (
        <Modal onClose={() => setModeDialog(null)}>
          <div className="modal-icon"><Play size={22} /></div>
          <h2>Choose your practice mode</h2>
          <p className="modal-intro">Select how you would like to take <strong>{modeDialog.title}</strong>.</p>
          <button className="mode-option" onClick={() => chooseMode('practice')}><span className="mode-icon"><BookOpen size={20} /></span><span><strong>Practice mode</strong><small>Jump between modules and practice at your own pace.</small></span><ChevronRight size={19} /></button>
          <button className="mode-option" onClick={() => chooseMode('exam')}><span className="mode-icon"><LockKeyhole size={20} /></span><span><strong>Exam mode</strong><small>Complete all 26 items in a timed, locked sequence.</small></span><ChevronRight size={19} /></button>
        </Modal>
      )}

      {hardwareOpen && (
        <Modal onClose={() => setHardwareOpen(false)} wide>
          <div className="hardware-heading"><span className="modal-icon"><AudioLines size={22} /></span><div><h2>Mic & speaker check</h2><p>Check your setup before starting. Text input remains available if microphone access is restricted.</p></div></div>
          <div className="hardware-grid">
            <div className="hardware-card"><div className="hardware-card-head"><span className="hardware-icon"><Mic size={19} /></span><span className={`status-dot ${micStatus}`} /></div><h3>Microphone</h3><p>{micStatus === 'passed' ? 'Microphone access confirmed.' : micStatus === 'failed' ? 'Access unavailable. Text fallback is available.' : 'Allow microphone access to speak your answers.'}</p><button className="outline-button" onClick={testMicrophone}>{micStatus === 'passed' ? 'Check again' : 'Test microphone'}</button></div>
            <div className="hardware-card"><div className="hardware-card-head"><span className="hardware-icon"><Volume2 size={19} /></span><span className={`status-dot ${speakerStatus}`} /></div><h3>Speaker</h3><p>{speakerStatus === 'passed' ? 'Sample audio played. Can you hear it?' : 'Play a short sample to check your speakers.'}</p><button className="outline-button" onClick={testSpeaker}>{speakerStatus === 'passed' ? 'Play again' : 'Test speaker'}</button></div>
          </div>
          <div className="hardware-note"><ShieldCheck size={16} /> Your answers and progress stay in this browser.</div>
          <div className="modal-actions"><button className="text-button" onClick={() => setHardwareOpen(false)}>Cancel</button><button className="primary-button" onClick={startAssessment}>Start assessment <ArrowRight size={16} /></button></div>
        </Modal>
      )}
    </main>
  )
}

function Modal({ children, onClose, wide = false }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className={`modal-panel ${wide ? 'modal-wide' : ''}`}>
        <button className="modal-close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        {children}
      </div>
    </div>
  )
}

function Assessment({
  session, currentQuestion, notice, transcriptWords, onBack, onSelectModule,
  onStartRecording, onStopRecording, onSubmit, onContinue, onTranscript, onFallback, onReplay, onToggleAudioText, onSelectOption,
}) {
  const module = MODULES[session.module - 1]
  const Icon = module.icon
  const count = getQuestionCount(session.data, session.module)
  const lastQuestion = session.index + 1 >= count
  const currentRecord = session.records.find((record) => record.module === session.module && record.question === session.index + 1)
  const displayedSeconds = session.seconds
  const progressPercent = Math.min(100, ((session.index + (session.answered ? 1 : 0)) / count) * 100)
  const moduleProgress = session.records.filter((record) => record.module === session.module).length
  const isMcq = isMcqModule(session.module)
  const speakingElapsed = Math.max(1, (session.speakingSeconds || 1) - session.seconds)
  const fillers = (session.transcript.match(/\b(um|uh|like|basically)\b/gi) || []).length

  return (
    <main className="assessment-shell">
      <header className="assessment-topbar">
        <button className="back-button" onClick={onBack}><ArrowLeft size={17} /><span>Exit test</span></button>
        <div className="assessment-brand"><span className="brand-mark small">C</span><span>CAPGEMINI EXCELLER <i>/</i> {session.data.title.toUpperCase()}</span></div>
        <span className={`mode-chip ${session.mode}`}>{session.mode === 'exam' ? <LockKeyhole size={13} /> : <BookOpen size={13} />}{session.mode === 'exam' ? 'EXAM MODE' : 'PRACTICE MODE'}</span>
      </header>

      <div className="assessment-layout">
        <aside className="module-sidebar">
          <div className="sidebar-label">ASSESSMENT MODULES</div>
          {MODULES.map((item, index) => {
            const ModuleIcon = item.icon
            const selected = session.module === item.id
            const completed = session.records.some((record) => record.module === item.id && record.question === getQuestionCount(session.data, item.id))
            const locked = session.mode === 'exam' && item.id !== session.module
            return (
              <button key={item.id} className={`module-nav ${selected ? 'selected' : ''} ${completed ? 'completed' : ''} ${locked ? 'locked' : ''}`} onClick={() => !locked && onSelectModule(item.id)} disabled={locked}>
                <span className="module-nav-icon">{completed ? <Check size={16} /> : <ModuleIcon size={16} />}</span>
                <span className="module-nav-copy"><strong>{String(index + 1).padStart(2, '0')} <i>{item.title}</i></strong><small>{item.detail}</small></span>
                {locked && <LockKeyhole size={13} className="lock-icon" />}
              </button>
            )
          })}
          <div className="sidebar-test-info"><span className="sidebar-label">YOUR SESSION</span><div className="session-test-title">{session.data.title}</div><div className="session-test-meta">{session.data.difficulty}% difficulty <span>·</span> {session.mode === 'exam' ? 'Sequence locked' : 'Free navigation'}</div></div>
        </aside>

        <section className="assessment-content">
          <div className="assessment-heading">
            <div><div className="eyebrow compact">MODULE {String(session.module).padStart(2, '0')} <span>·</span> {session.mode === 'exam' ? 'EXAM SESSION' : 'PRACTICE SESSION'}</div><h1><span className="heading-icon"><Icon size={22} /></span>{module.title}</h1><p>{module.detail}</p></div>
            <div className={`timer-card ${displayedSeconds <= 10 ? 'timer-low' : ''}`}><Clock3 size={17} /><div><small>TIME REMAINING</small><strong>{formatTime(displayedSeconds)}</strong></div></div>
          </div>

          <div className="question-progress"><div className="question-progress-top"><span>QUESTION <strong>{String(session.index + 1).padStart(2, '0')}</strong> <i>OF</i> {String(count).padStart(2, '0')}</span><span>{moduleProgress} answered</span></div><div className="question-track"><span style={{ width: `${progressPercent}%` }} /></div></div>
          {notice && <div className="notice-banner inline-notice" role="status" aria-live="polite"><CircleHelp size={16} />{notice}</div>}

          <div className={`question-panel module-${session.module}`}>
            {!session.answered && (
              <>
                {session.module === 1 && <McqQuestion question={currentQuestion} selectedOption={session.selectedOption} onSelectOption={onSelectOption} label="SITUATIONAL SCENARIO" />}
                {session.module === 2 && <>
                  <div className="prompt-label">BUSINESS PASSAGE</div>
                  <div className="reading-passage"><p>{session.data.readingComprehension.passage}</p></div>
                  <McqQuestion question={currentQuestion} selectedOption={session.selectedOption} onSelectOption={onSelectOption} label="READING QUESTION" />
                </>}
                {session.module === 3 && <>
                  <div className="audio-stage"><span className="audio-orb"><AudioLines size={28} /></span><div><div className="prompt-label">WORKPLACE AUDIO CLIP</div><p>Listen to the clip, then answer each question. Replay as often as needed.</p></div></div>
                  <div className="audio-controls">
                    <button className="audio-play-button" onClick={onReplay}><Volume2 size={17} />Play / Replay Audio</button>
                    <button className="audio-text-button" onClick={onToggleAudioText}>{session.showAudioText ? 'Hide transcript' : 'Show transcript'}</button>
                    {!session.showAudioText && <span className="audio-hidden-note"><LockKeyhole size={14} /> Transcript hidden unless you reveal it</span>}
                  </div>
                  {session.showAudioText && <div className="audio-revealed-text"><span className="prompt-label">AUDIO TRANSCRIPT</span><p>{session.data.listeningComprehension.transcript}</p></div>}
                  <McqQuestion question={currentQuestion} selectedOption={session.selectedOption} onSelectOption={onSelectOption} label="LISTENING QUESTION" />
                </>}
                {session.module === 4 && <>
                  <div className="topic-label"><span>WORKPLACE SITUATION · QUESTION {session.index + 1}</span><span>{session.phase === 'prep' ? 'PREPARATION' : 'SPEAK NOW'}</span></div>
                  <h2 className="topic-text">{currentQuestion}</h2>
                  <p className="instruction-text">{session.phase === 'prep' ? `Organize your thoughts. Speaking begins automatically after ${session.data.spokenPrompts[session.index].preparationSeconds} seconds.` : `Speak naturally. The ${Math.floor(session.speakingSeconds / 60)}${session.speakingSeconds % 60 ? ` minutes ${session.speakingSeconds % 60} seconds` : ' minutes'} timer will submit your response automatically.`}</p>
                  {session.phase === 'speaking' && <div className="speaking-metrics"><div><strong>{transcriptWords}</strong><small>WORDS</small></div><div><strong>{Math.round((transcriptWords / speakingElapsed) * 60)}</strong><small>WPM</small></div><div><strong>{fillers}</strong><small>FILLERS</small></div></div>}
                  {session.phase === 'prep' && <div className="prep-note"><Clock3 size={15} /> Speaking starts in {displayedSeconds} seconds.</div>}
                </>}
                {session.module === 5 && <McqQuestion question={currentQuestion} selectedOption={session.selectedOption} onSelectOption={onSelectOption} label={currentQuestion.type || 'VERBAL ABILITY'} />}

                {session.module === 4 && session.phase === 'speaking' && (
                  <div className="answer-zone">
                    <div className="answer-label-row"><span className="prompt-label">{session.fallback ? 'TYPE YOUR RESPONSE' : 'YOUR RESPONSE'}</span><button className="toggle-fallback" onClick={() => onFallback(!session.fallback)}>{session.fallback ? <><Mic size={14} /> Use microphone</> : <>Use text input instead</>}</button></div>
                    {session.fallback
                      ? <textarea className="fallback-input" value={session.transcript} onChange={(event) => onTranscript(event.target.value)} placeholder="Type what you would say..." />
                      : <div className={`transcript-box ${session.listening ? 'recording' : ''}`}><div className="transcript-indicator">{session.listening ? <><span className="recording-pulse" /> Listening</> : session.transcript ? <><CheckCircle2 size={14} /> Transcript captured</> : <><Mic size={14} /> Microphone ready</>}</div><p>{session.transcript || 'Your live speech transcript will appear here…'}</p><button className={`record-button ${session.listening ? 'recording' : ''}`} onClick={session.listening ? onStopRecording : onStartRecording} aria-label={session.listening ? 'Stop recording' : 'Start recording'}>{session.listening ? <MicOff size={19} /> : <Mic size={19} />}</button></div>}
                  </div>
                )}
              </>
            )}

            {session.answered && (
              <div className="answer-review">
                <div className={`review-score ${currentRecord?.score >= 65 ? 'good' : 'needs-work'}`}><span>{currentRecord?.score ?? 0}%</span><small>{isMcq ? 'ANSWER SCORE' : session.module === 4 ? 'SPEAKING FLUENCY SCORE' : 'WORD-MATCH SIMILARITY'}</small></div>
                {isMcq && <div className="review-answer"><span className="prompt-label">{session.module === 1 ? 'SITUATIONAL SCENARIO' : 'QUESTION'}</span><p>{currentRecord?.questionPrompt}</p></div>}
                {currentRecord?.context && <div className="review-answer"><span className="prompt-label">{session.module === 2 ? 'PASSAGE' : 'AUDIO TRANSCRIPT'}</span><p>{currentRecord.context}</p></div>}
                <div className="review-answer"><span className="prompt-label">EXPECTED ANSWER</span><p>{currentRecord?.expected}</p></div>
                {currentRecord?.explanation && <div className="mcq-explanation"><strong>Explanation:</strong> {currentRecord.explanation}</div>}
                <div className="review-answer user-answer"><span className="prompt-label">YOUR RESPONSE</span><p>{currentRecord?.response}</p></div>
                {session.module === 4 && currentRecord && <div className="review-metrics"><span>{currentRecord.wordCount} words</span><span>{currentRecord.wpm} WPM</span><span>{currentRecord.fillers} filler words</span></div>}
                <div className="review-bottom"><span><CheckCircle2 size={16} /> Response saved</span><button className="primary-button" onClick={onContinue}>{lastQuestion && (session.module === 5 || session.mode === 'practice') ? 'View scorecard' : lastQuestion ? 'Continue to next module' : 'Next question'} <ArrowRight size={16} /></button></div>
              </div>
            )}
          </div>

          {!session.answered && (
            <div className="assessment-actions">
              <div className="action-hint">{session.module === 4 && session.phase === 'prep' ? 'Collect your thoughts before speaking.' : isMcq ? 'Select one answer, then submit to see the explanation.' : 'Your response is evaluated when you continue.'}</div>
              {session.module === 4 && session.phase === 'prep'
                ? <button className="primary-button" disabled>{`Preparing · ${displayedSeconds}s`} <Clock3 size={16} /></button>
                : <button className="primary-button" onClick={() => onSubmit()}>{session.module === 4 ? 'Finish speaking' : isMcq ? 'Submit answer' : 'Submit response'} <ArrowRight size={16} /></button>}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

function McqQuestion({ question, selectedOption, onSelectOption, label }) {
  return (
    <div className="mcq-section">
      <div className="prompt-label">{label}</div>
      <div className="mcq-question">{question.question}</div>
      <div className="mcq-options" role="group" aria-label="Answer options">
        {question.options.map((option, index) => (
          <button key={option} className={`mcq-option ${selectedOption === index ? 'selected' : ''}`} onClick={() => onSelectOption(index)} aria-pressed={selectedOption === index}>
            <span className="option-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>{selectedOption === index && <Check size={17} />}
          </button>
        ))}
      </div>
    </div>
  )
}

function Scorecard({ detail, onDashboard }) {
  const records = detail.records
  const categories = [
    { moduleId: 1, title: 'Situational awareness', icon: Activity, note: 'Workplace communication & ethics' },
    { moduleId: 2, title: 'Reading comprehension', icon: BookOpen, note: 'Passage details, main idea & inference' },
    { moduleId: 3, title: 'Listening comprehension', icon: Headphones, note: 'Audio-clip details & inference' },
    { moduleId: 4, title: 'Spoken communication', icon: Mic, note: 'Workplace scenarios, fluency & WPM' },
    { moduleId: 5, title: 'Grammar & sentence correction', icon: AudioLines, note: 'Usage, clauses & error detection' },
  ]
  return (
    <main className="scorecard-shell">
      <header className="assessment-topbar score-topbar"><button className="back-button" onClick={onDashboard}><ArrowLeft size={17} /><span>Dashboard</span></button><div className="assessment-brand"><span className="brand-mark small">C</span><span>ASSESSMENT RESULTS</span></div><span className="mode-chip practice"><Award size={13} /> SCORECARD</span></header>
      <section className="scorecard-content">
        <div className="score-hero">
          <div className={`score-medallion ${detail.passed ? 'passed' : 'failed'}`}><span>{detail.score}</span><small>OUT OF 100</small></div>
          <div className="score-hero-copy"><div className="eyebrow compact">MOCK TEST {String(detail.testId).padStart(2, '0')} · {detail.mode.toUpperCase()} MODE</div><h1>{detail.passed ? 'Strong work.' : 'Keep building.'}</h1><p>{detail.complete ? 'You completed all 26 scored items.' : 'This score reflects the items you completed in this practice session.'}</p><span className={`result-status ${detail.passed ? 'pass' : 'fail'}`}>{detail.passed ? <CheckCircle2 size={15} /> : <Activity size={15} />}{detail.passed ? 'PASS' : 'NOT YET PASSING'} <i>·</i> {detail.passed ? '65% threshold met' : '65% needed to pass'}</span></div>
          <div className="result-date"><small>TEST DATE</small><strong>{new Date(detail.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</strong><small>{detail.difficulty}% difficulty</small></div>
        </div>
        <div className="section-title-row"><div><h2>Five-module breakdown</h2><p>Scores are based on your responses across the new 26-item blueprint.</p></div><button className="outline-button" onClick={onDashboard}><ArrowLeft size={15} /> Back to dashboard</button></div>
        <div className="score-breakdown">{categories.map((item) => {
          const Icon = item.icon
          const scores = records.filter((record) => record.module === item.moduleId).map((record) => record.score)
          const score = scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : 0
          return <article className="breakdown-card" key={item.title}><div className="breakdown-heading"><span><Icon size={17} /></span><strong>{item.title}</strong></div><div className="breakdown-score">{score}<small>%</small></div><div className="breakdown-track"><span style={{ width: `${score}%` }} /></div><p>{item.note}</p></article>
        })}</div>
        <div className="review-section"><div className="section-title-row"><div><h2>Question-by-question review</h2><p>Review expected answers, spoken transcripts, and explanations.</p></div><span className="review-count">{records.length} / 26 items</span></div>
          {MODULES.map((module) => {
            const entries = records.filter((record) => record.module === module.id)
            if (!entries.length) return null
            const Icon = module.icon
            return <section className="review-module" key={module.id}><div className="review-module-head"><span className="module-nav-icon"><Icon size={16} /></span><h3>Module {module.id}: {module.title}</h3><span>{entries.length} responses</span></div>
              {entries.map((record) => <article className="review-question" key={`${module.id}-${record.question}`}><div className="review-question-meta"><strong>Question {String(record.question).padStart(2, '0')}</strong><span className={record.score >= 65 ? 'review-pass' : 'review-fail'}>{record.score}%</span></div>{record.questionPrompt && <p className="score-review-prompt">{record.questionPrompt}</p>}{record.context && <div className="review-context"><small>{module.id === 2 ? 'PASSAGE' : 'AUDIO TRANSCRIPT'}</small><p>{record.context}</p></div>}<div className="review-columns"><div><small>EXPECTED ANSWER</small><p>{record.expected}</p></div><div><small>YOUR RESPONSE</small><p>{record.response}</p></div></div>{record.explanation && <div className="review-extra"><strong>Explanation:</strong> {record.explanation}</div>}{record.wpm !== null && <div className="review-extra">Speaking pace {record.wpm} WPM <span>·</span> {record.wordCount} words <span>·</span> {record.fillers} filler words</div>}</article>)}
            </section>
          })}
        </div>
        <div className="scorecard-footer"><span><ShieldCheck size={16} /> Results are stored locally in your browser.</span><button className="primary-button" onClick={onDashboard}>Return to dashboard <ArrowRight size={16} /></button></div>
      </section>
    </main>
  )
}

export default App
