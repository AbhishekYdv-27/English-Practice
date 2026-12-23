import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowLeft, ArrowRight, AudioLines, Award, BookOpen, Check, CheckCircle2,
  ChevronRight, CircleHelp, Clock3, Headphones, LockKeyhole, MessageSquareText, Mic, MicOff,
  BookText, SpellCheck,
  Play, ShieldCheck, Volume2, X,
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
  { id: 1, title: 'Read Aloud', detail: '6 questions · 15 sec each', icon: BookOpen },
  { id: 2, title: 'Listen & Repeat', detail: '8 questions · 15 sec each', icon: Headphones },
  { id: 3, title: 'Sentence Builds', detail: '5 questions · 15 sec each', icon: Activity },
  { id: 4, title: 'Story Retelling', detail: '2 stories · 30 sec each', icon: AudioLines },
  { id: 5, title: 'Open Speaking', detail: '2 topics · 20 sec prep + 45 sec', icon: Mic },
  { id: 6, title: 'Grammar & Sentence Correction', detail: '6 questions · 20 sec each', icon: SpellCheck },
  { id: 7, title: 'Situational Awareness', detail: '4 questions · 25 sec each', icon: MessageSquareText },
  { id: 8, title: 'Reading Comprehension', detail: '1 passage · 4 questions · 90 sec', icon: BookText },
]
const STORAGE_KEY = 'capgemini-exceller-progress-v2'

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

function storyScore(expected, actual) {
  const facts = [...new Set(normalizeWords(expected).filter((word) => word.length > 4 || /\d/.test(word)))]
  if (!facts.length) return wordMatchScore(expected, actual)
  const said = new Set(normalizeWords(actual))
  return Math.round((facts.filter((word) => said.has(word)).length / facts.length) * 100)
}

function getQuestionCount(data, moduleId) {
  if (moduleId === 1) return data.readAloud.length
  if (moduleId === 2) return data.listenRepeat.length
  if (moduleId === 3) return data.builds.length
  if (moduleId === 4) return data.stories.length
  if (moduleId === 5) return data.topics.length
  if (moduleId === 6) return data.grammar.length
  if (moduleId === 7) return data.situational.length
  if (moduleId === 8) return data.readingComprehension.questions.length
  return 0
}

function getDuration(moduleId, phase = 'ready') {
  if (moduleId === 4) return 30
  if (moduleId === 5) return phase === 'prep' ? 20 : 45
  if (moduleId === 6) return 20
  if (moduleId === 7) return 25
  if (moduleId === 8) return 90
  return 15
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function getExpected(data, moduleId, index) {
  if (moduleId === 1) return data.readAloud[index]
  if (moduleId === 2) return data.listenRepeat[index]
  if (moduleId === 3) return data.builds[index].answer
  if (moduleId === 4) return data.stories[index]
  if (moduleId === 5) return data.topics[index]
  const questions = moduleId === 6 ? data.grammar : moduleId === 7 ? data.situational : data.readingComprehension.questions
  return questions[index].options[questions[index].correctIndex]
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

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  }, [progress])

  useEffect(() => () => {
    recognitionRef.current?.stop()
    window.speechSynthesis?.cancel()
  }, [])

  const currentQuestion = useMemo(() => {
    if (!session) return null
    if (session.module === 1) return session.data.readAloud[session.index]
    if (session.module === 2) return session.data.listenRepeat[session.index]
    if (session.module === 3) return session.data.builds[session.index]
    if (session.module === 4) return session.data.stories[session.index]
    if (session.module === 5) return session.data.topics[session.index]
    if (session.module === 6) return session.data.grammar[session.index]
    if (session.module === 7) return session.data.situational[session.index]
    return session.data.readingComprehension.questions[session.index]
  }, [session])

  const activeTranscriptWords = useMemo(
    () => normalizeWords(session?.transcript || '').length,
    [session?.transcript],
  )

  const speakText = useCallback((text) => {
    if (!('speechSynthesis' in window)) {
      setNotice('Text-to-speech is not available in this browser. You can continue with the text fallback.')
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-US'
    utterance.rate = 0.92
    window.speechSynthesis.speak(utterance)
  }, [])

  useEffect(() => {
    if (!session || session.answered || session.module === 1 || session.module === 5 || session.module >= 6) return
    const audio = session.module === 2
      ? session.data.listenRepeat[session.index]
      : session.module === 3
        ? session.data.builds[session.index].parts.join(' ... ')
        : session.data.stories[session.index]
    const timer = window.setTimeout(() => speakText(audio), 350)
    return () => {
      window.clearTimeout(timer)
      window.speechSynthesis?.cancel()
    }
  }, [session?.module, session?.index, session?.answered, session?.data, speakText])

  const beginListening = useCallback(() => {
    const SpeechRecognition = getCurrentUserAgent()
    if (!SpeechRecognition) {
      setNotice('Speech recognition is not supported here. Turn on text-input fallback to answer.')
      setSession((current) => current && ({ ...current, fallback: true }))
      return
    }
    try {
      const recognition = new SpeechRecognition()
      recognition.lang = 'en-US'
      recognition.continuous = true
      recognition.interimResults = true
      recognition.onresult = (event) => {
        let transcript = ''
        for (let index = 0; index < event.results.length; index += 1) {
          transcript += `${event.results[index][0].transcript} `
        }
        const now = Date.now()
        if (lastSpeechAtRef.current && now - lastSpeechAtRef.current > 1500) {
          setSession((current) => current && ({ ...current, pauseCount: current.pauseCount + 1 }))
        }
        lastSpeechAtRef.current = now
        setSession((current) => current && ({ ...current, transcript: transcript.trim(), listening: true }))
      }
      recognition.onerror = (event) => {
        setSession((current) => current && ({ ...current, listening: false }))
        setNotice(event.error === 'not-allowed'
          ? 'Microphone access was blocked. Enable text-input fallback to continue.'
          : `Speech recognition stopped (${event.error}). You can use text-input fallback.`)
      }
      recognition.onend = () => {
        setSession((current) => current && ({ ...current, listening: false }))
      }
      recognitionRef.current?.stop()
      recognitionRef.current = recognition
      lastSpeechAtRef.current = 0
      setSession((current) => current && ({ ...current, listening: true, fallback: false }))
      recognition.start()
    } catch {
      setNotice('Could not start speech recognition. Check microphone permissions or use text-input fallback.')
      setSession((current) => current && ({ ...current, listening: false, fallback: true }))
    }
  }, [])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    setSession((current) => current && ({ ...current, listening: false }))
  }, [])

  const makeRecord = useCallback((response, scoreOverride) => {
    const expected = getExpected(session.data, session.module, session.index)
    const mcq = session.module >= 6
    const mcqQuestions = session.module === 6
      ? session.data.grammar
      : session.module === 7
        ? session.data.situational
        : session.data.readingComprehension.questions
    const mcqQuestion = mcq ? mcqQuestions[session.index] : null
    const actualResponse = mcq
      ? (session.selectedOption === null ? '(No option selected)' : mcqQuestion.options[session.selectedOption])
      : response
    const score = scoreOverride ?? (mcq
      ? (session.selectedOption === mcqQuestion.correctIndex ? 100 : 0)
      : (
      session.module === 4
        ? storyScore(expected, response)
        : session.module === 5
          ? Math.min(100, Math.round((Math.min(normalizeWords(response).length, 75) / 75) * 75 + (normalizeWords(response).length > 0 ? 25 : 0)))
          : wordMatchScore(expected, response)
      ))
    const wordCount = normalizeWords(actualResponse).length
    return {
      module: session.module,
      question: session.index + 1,
      questionPrompt: mcqQuestion?.question,
      expected,
      response: actualResponse || '(No response recorded)',
      explanation: mcqQuestion?.explanation,
      score,
      wordCount,
      wpm: session.module === 5
        ? Math.round(wordCount / (Math.max(1, 45 - session.seconds) / 60))
        : null,
      fillers: session.module === 5 ? (response.match(/\b(um|uh|like|basically)\b/gi) || []).length : 0,
      pauses: session.module === 5
        ? (session.pauseCount || 0) + (session.fallback ? (response.match(/[,;.!?]/g) || []).length : 0)
        : 0,
    }
  }, [session])

  const submitAnswer = useCallback((textOverride) => {
    if (!session || session.answered || lockRef.current) return
    lockRef.current = true
    stopListening()
    const response = (textOverride ?? session.transcript ?? '').trim()
    const record = makeRecord(response)
    setSession((current) => current && ({
      ...current,
      records: [...current.records.filter((item) => item.module !== record.module || item.question !== record.question), record],
      answered: true,
      currentScore: record.score,
      transcript: response,
    }))
    lockRef.current = false
  }, [makeRecord, session, stopListening])

  const finishAssessment = useCallback((records, data, mode) => {
    const average = records.length
      ? Math.round(records.reduce((total, record) => total + record.score, 0) / records.length)
      : 0
    const questionTotals = [1, 2, 3, 4, 5, 6, 7, 8].map((id) =>
      records.filter((record) => record.module === id).length === getQuestionCount(data, id))
    const complete = questionTotals.every(Boolean)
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
      const nextIndex = session.index + 1
      const nextPhase = session.module === 5 ? 'prep' : 'ready'
      setSession((current) => ({
        ...current,
        index: nextIndex,
        seconds: current.module === 8 ? current.seconds : getDuration(current.module, nextPhase),
        phase: nextPhase,
        answered: false,
        transcript: '',
        selectedOption: null,
        pauseCount: 0,
        replayCount: 0,
        audioPlayed: false,
      }))
      return
    }
    if (session.module === 8) {
      finishAssessment(session.records, session.data, session.mode)
      return
    }
    if (session.mode === 'exam') {
      const nextModule = session.module + 1
      const nextPhase = nextModule === 5 ? 'prep' : 'ready'
      setSession((current) => ({
        ...current,
        module: nextModule,
        index: 0,
        seconds: getDuration(nextModule, nextPhase),
        phase: nextPhase,
        answered: false,
        transcript: '',
        selectedOption: null,
        pauseCount: 0,
        replayCount: 0,
        audioPlayed: false,
      }))
      return
    }
    setSession((current) => ({
      ...current,
      module: 1,
      index: 0,
      seconds: getDuration(1),
      phase: 'ready',
      answered: false,
      transcript: '',
      selectedOption: null,
      pauseCount: 0,
      replayCount: 0,
      audioPlayed: false,
    }))
  }, [finishAssessment, session])

  const onTimerExpired = useCallback(() => {
    if (!session || session.answered) return
    if (session.module === 5 && session.phase === 'prep') {
      setSession((current) => current && ({ ...current, phase: 'speaking', seconds: 45, transcript: '' }))
      window.setTimeout(beginListening, 250)
      return
    }
    submitAnswer(session.transcript)
  }, [beginListening, session, submitAnswer])

  useEffect(() => {
    if (!session || session.answered) return undefined
    if (session.seconds <= 0) {
      onTimerExpired()
      return undefined
    }
    const timer = window.setTimeout(() => {
      setSession((current) => current && ({ ...current, seconds: Math.max(0, current.seconds - 1) }))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [session?.seconds, session?.answered, onTimerExpired])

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
    const mode = pendingTest.mode
    const phase = 'ready'
    setSession({
      data: pendingTest,
      mode,
      module: 1,
      index: 0,
      phase,
      seconds: getDuration(1),
      records: [],
      transcript: '',
      selectedOption: null,
      pauseCount: 0,
      fallback: false,
      listening: false,
      answered: false,
      replayCount: 0,
      audioPlayed: false,
    })
    setHardwareOpen(false)
    setPendingTest(null)
    setNotice('')
    setScorecard(null)
  }

  const testSpeaker = () => {
    if (!('speechSynthesis' in window)) {
      setSpeakerStatus('failed')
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
    window.speechSynthesis?.cancel()
    const phase = id === 5 ? 'prep' : 'ready'
    setSession((current) => ({
      ...current,
      module: id,
      index: 0,
      phase,
      seconds: getDuration(id, phase),
      transcript: '',
      selectedOption: null,
      pauseCount: 0,
      answered: false,
      replayCount: 0,
      audioPlayed: false,
    }))
  }

  const replayAudio = () => {
    if (!session || session.replayCount >= 1) return
    const audio = session.module === 2
      ? session.data.listenRepeat[session.index]
      : session.module === 3
        ? session.data.builds[session.index].parts.join(' ... ')
        : session.data.stories[session.index]
    setSession((current) => ({ ...current, replayCount: current.replayCount + 1 }))
    speakText(audio)
  }

  if (session) {
    return (
      <Assessment
        session={session}
        currentQuestion={currentQuestion}
        notice={notice}
        transcriptWords={activeTranscriptWords}
        onBack={() => {
          stopListening()
          window.speechSynthesis?.cancel()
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
      />
    )
  }

  if (scorecard) {
    return <Scorecard detail={scorecard} onDashboard={() => setScorecard(null)} />
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark">C</span>
          <span><strong>Capgemini</strong><small>EXCELLER ENGLISH SIMULATOR</small></span>
        </a>
        <div className="topbar-right">
          <span className="local-pill"><span /> Local practice mode</span>
          <button className="icon-button help-button" aria-label="About this simulator" onClick={() => setNotice('Practice simulator using browser speech APIs. Your progress is saved only in this browser.')}>
            <CircleHelp size={18} />
          </button>
        </div>
      </header>

      <section className="dashboard-hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> ENGLISH COMMUNICATION ASSESSMENT</div>
          <h1>Speak with confidence.<br /><span>Perform at your best.</span></h1>
          <p>Build your fluency for the Capgemini Exceller assessment with eight progressive, full-length practice simulations.</p>
          <div className="hero-meta">
            <span><CheckCircle2 size={16} /> 8 complete mock tests</span>
            <span><Clock3 size={16} /> 45–60 min each</span>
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
                <div className="card-modules"><span><BookOpen size={14} /> 8 modules</span><span><Clock3 size={14} /> Full length</span></div>
                <div className="card-footer">
                  <span className="best-score">{result?.bestScore ? <>Best <strong>{result.bestScore}%</strong></> : 'Not started'}</span>
                  <button className="card-start" onClick={() => openTest(test)} aria-label={`Start ${test.title}`}>
                    {result?.completed ? 'Practice again' : 'Start test'} <ArrowRight size={15} />
                  </button>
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
          <button className="mode-option" onClick={() => chooseMode('practice')}>
            <span className="mode-icon"><BookOpen size={20} /></span><span><strong>Practice mode</strong><small>Jump between modules and practice at your own pace.</small></span><ChevronRight size={19} />
          </button>
          <button className="mode-option" onClick={() => chooseMode('exam')}>
            <span className="mode-icon"><LockKeyhole size={20} /></span><span><strong>Exam mode</strong><small>Complete all eight modules in a timed, locked sequence.</small></span><ChevronRight size={19} />
          </button>
        </Modal>
      )}

      {hardwareOpen && (
        <Modal onClose={() => setHardwareOpen(false)} wide>
          <div className="hardware-heading"><span className="modal-icon"><AudioLines size={22} /></span><div><h2>Mic & speaker check</h2><p>Check your setup before starting. You can also use text input if your microphone is unavailable.</p></div></div>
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
  onStartRecording, onStopRecording, onSubmit, onContinue, onTranscript, onFallback, onReplay, onSelectOption,
}) {
  const module = MODULES[session.module - 1]
  const Icon = module.icon
  const count = getQuestionCount(session.data, session.module)
  const lastQuestion = session.index + 1 >= count
  const currentRecord = session.records.find((record) => record.module === session.module && record.question === session.index + 1)
  const expected = getExpected(session.data, session.module, session.index)
  const displayedSeconds = session.seconds
  const progressPercent = Math.min(100, ((session.index + (session.answered ? 1 : 0)) / count) * 100)
  const moduleProgress = session.records.filter((record) => record.module === session.module).length
  const audioHeading = session.module === 2 ? 'Listen carefully' : session.module === 3 ? 'Listen to the phrases' : 'Listen to the story'
  const speakingElapsed = Math.max(1, 45 - session.seconds)
  const isMcq = session.module >= 6
  const readingPassage = session.module === 8 ? session.data.readingComprehension.passage : ''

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

          {notice && <div className="notice-banner inline-notice"><CircleHelp size={16} />{notice}</div>}

          <div className={`question-panel module-${session.module}`}>
            {!session.answered && (
              <>
                {session.module === 1 && <><div className="prompt-label">READ THE SENTENCE ALOUD</div><div className="read-sentence">{currentQuestion}</div><p className="instruction-text">Speak clearly at a natural pace. Your transcript and word-match score will appear after you submit.</p></>}

                {session.module === 2 && <><div className="audio-stage"><span className="audio-orb"><AudioLines size={28} /></span><div><div className="prompt-label">{audioHeading.toUpperCase()}</div><p>Listen once, then repeat the sentence from memory.</p></div></div><div className="audio-controls"><button className="audio-play-button" onClick={onReplay} disabled={session.replayCount >= 1}><Volume2 size={17} />{session.replayCount >= 1 ? 'Replay used' : `Replay (${1 - session.replayCount} left)`}</button><span className="audio-hidden-note"><LockKeyhole size={14} /> Sentence hidden until you answer</span></div></>}

                {session.module === 3 && <><div className="audio-stage"><span className="audio-orb"><AudioLines size={28} /></span><div><div className="prompt-label">REARRANGE THE PHRASES</div><p>Listen to each shuffled phrase and say the complete sentence in the correct order.</p></div></div><div className="audio-controls"><button className="audio-play-button" onClick={onReplay} disabled={session.replayCount >= 1}><Volume2 size={17} />{session.replayCount >= 1 ? 'Replay used' : `Replay phrases (${1 - session.replayCount} left)`}</button><span className="audio-hidden-note"><LockKeyhole size={14} /> Phrases are audio only</span></div></>}

                {session.module === 4 && <><div className="story-prompt"><span className="story-label"><AudioLines size={16} /> STORY {String(session.index + 1).padStart(2, '0')}</span><h2>Listen, remember the key details, then retell the story.</h2><p>Include the people, timing, figures, and outcome you recall.</p></div><div className="audio-controls story-controls"><button className="audio-play-button" onClick={onReplay} disabled={session.replayCount >= 1}><Volume2 size={17} />{session.replayCount >= 1 ? 'Replay used' : `Replay story (${1 - session.replayCount} left)`}</button><span className="audio-hidden-note"><LockKeyhole size={14} /> Story text stays hidden</span></div></>}

                {session.module === 5 && <><div className="topic-label"><span>YOUR SPEAKING TOPIC</span><span>{session.phase === 'prep' ? 'PREPARATION' : 'SPEAK NOW'}</span></div><h2 className="topic-text">{currentQuestion}</h2><p className="instruction-text">{session.phase === 'prep' ? 'Use this time to organize your thoughts. Speaking begins automatically when preparation ends.' : 'Speak naturally and develop your point with examples. The timer will stop automatically.'}</p><div className="speaking-metrics"><div><strong>{wordCount}</strong><small>WORDS</small></div><div><strong>{session.phase === 'prep' ? 0 : Math.round((wordCount / speakingElapsed) * 60)}</strong><small>WPM</small></div><div><strong>{session.pauseCount || 0}</strong><small>PAUSES</small></div><div><strong>{(session.transcript.match(/\b(um|uh|like|basically)\b/gi) || []).length}</strong><small>FILLERS</small></div></div></>}

                {isMcq && <div className="mcq-section">
                  {session.module === 8 && <div className="reading-passage"><span className="prompt-label">READING PASSAGE</span><p>{readingPassage}</p></div>}
                  <div className="mcq-question">{currentQuestion.question}</div>
                  <div className="mcq-options" role="group" aria-label="Answer options">
                    {currentQuestion.options.map((option, index) => <button key={option} className={`mcq-option ${session.selectedOption === index ? 'selected' : ''}`} onClick={() => onSelectOption(index)} aria-pressed={session.selectedOption === index}><span className="option-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>{session.selectedOption === index && <Check size={17} />}</button>)}
                  </div>
                </div>}

                {session.module <= 4 && (
                  <div className="answer-zone">
                    <div className="answer-label-row"><span className="prompt-label">{session.fallback ? 'TYPE YOUR RESPONSE' : 'YOUR RESPONSE'}</span><button className="toggle-fallback" onClick={() => onFallback(!session.fallback)}>{session.fallback ? <><Mic size={14} /> Use microphone</> : <>Use text input instead</>}</button></div>
                    {session.fallback ? <textarea className="fallback-input" value={session.transcript} onChange={(event) => onTranscript(event.target.value)} placeholder="Type what you would say..." /> : <div className={`transcript-box ${session.listening ? 'recording' : ''}`}><div className="transcript-indicator">{session.listening ? <><span className="recording-pulse" /> Listening</> : session.transcript ? <><CheckCircle2 size={14} /> Transcript captured</> : <><Mic size={14} /> Microphone ready</>}</div><p>{session.transcript || 'Your live speech transcript will appear here…'}</p><button className={`record-button ${session.listening ? 'recording' : ''}`} onClick={session.listening ? onStopRecording : onStartRecording} aria-label={session.listening ? 'Stop recording' : 'Start recording'}>{session.listening ? <MicOff size={19} /> : <Mic size={19} />}</button></div>}
                    {session.module === 1 && <div className="accuracy-hint"><Activity size={14} /> {session.transcript ? `Live word-match accuracy: ${wordMatchScore(currentQuestion, session.transcript)}%` : 'Word-match accuracy appears as you speak.'}</div>}
                  </div>
                )}

                {session.module === 5 && session.phase === 'speaking' && <div className="answer-zone"><div className="answer-label-row"><span className="prompt-label">LIVE TRANSCRIPT</span><button className="toggle-fallback" onClick={() => onFallback(!session.fallback)}>{session.fallback ? <><Mic size={14} /> Use microphone</> : <>Use text input instead</>}</button></div>{session.fallback ? <textarea className="fallback-input" value={session.transcript} onChange={(event) => onTranscript(event.target.value)} placeholder="Type a transcript of your response..." /> : <div className={`transcript-box ${session.listening ? 'recording' : ''}`}><div className="transcript-indicator">{session.listening ? <><span className="recording-pulse" /> Listening</> : <><Mic size={14} /> Ready to speak</>}</div><p>{session.transcript || 'Your response transcript will appear here…'}</p><button className={`record-button ${session.listening ? 'recording' : ''}`} onClick={session.listening ? onStopRecording : onStartRecording}>{session.listening ? <MicOff size={19} /> : <Mic size={19} />}</button></div>}</div>}

                {session.module === 5 && session.phase === 'prep' && <div className="prep-note"><Clock3 size={15} /> Speaking starts in {displayedSeconds} seconds.</div>}
              </>
            )}

            {session.answered && (
              <div className="answer-review">
                <div className={`review-score ${currentRecord?.score >= 65 ? 'good' : 'needs-work'}`}><span>{currentRecord?.score ?? session.currentScore}%</span><small>{isMcq ? 'CORRECT ANSWER SCORE' : session.module === 4 ? 'KEY DETAIL COVERAGE' : session.module === 5 ? 'SPEAKING FLUENCY' : 'WORD-MATCH ACCURACY'}</small></div>
                {isMcq && session.module === 8 && <div className="review-answer"><span className="prompt-label">READING PASSAGE</span><p>{readingPassage}</p></div>}
                {isMcq && <div className="review-answer"><span className="prompt-label">QUESTION</span><p>{currentRecord?.questionPrompt}</p></div>}
                <div className="review-answer"><span className="prompt-label">EXPECTED ANSWER</span><p>{expected}</p></div>
                {currentRecord?.explanation && <div className="mcq-explanation"><strong>Why:</strong> {currentRecord.explanation}</div>}
                <div className="review-answer user-answer"><span className="prompt-label">YOUR RESPONSE</span><p>{currentRecord?.response || '(No response recorded)'}</p></div>
                {session.module === 5 && currentRecord && <div className="review-metrics"><span>{currentRecord.wordCount} words</span><span>{currentRecord.wpm} WPM</span><span>{currentRecord.pauses} pauses</span><span>{currentRecord.fillers} fillers</span></div>}
                <div className="review-bottom"><span><CheckCircle2 size={16} /> Response saved</span><button className="primary-button" onClick={onContinue}>{session.module === 8 && lastQuestion ? 'View scorecard' : lastQuestion ? 'Continue to next module' : 'Next question'} <ArrowRight size={16} /></button></div>
              </div>
            )}
          </div>

          {!session.answered && (
            <div className="assessment-actions">
              <div className="action-hint">{session.module === 5 && session.phase === 'prep' ? 'Collect your thoughts before speaking.' : isMcq ? 'Select one answer, then submit to see the explanation.' : 'Your response is evaluated when you continue.'}</div>
              {session.module === 5 && session.phase === 'prep'
                ? <button className="primary-button" disabled>{`Preparing · ${displayedSeconds}s`} <Clock3 size={16} /></button>
                : <button className="primary-button" onClick={() => onSubmit(session.transcript)} disabled={isMcq && session.selectedOption === null}>{session.module === 5 ? 'Finish speaking' : isMcq ? 'Submit answer' : 'Submit response'} <ArrowRight size={16} /></button>}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

function Scorecard({ detail, onDashboard }) {
  const records = detail.records
  const averageFor = (modules) => {
    const scores = records.filter((record) => modules.includes(record.module)).map((record) => record.score)
    return scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0
  }
  const scores = [
    { title: 'Listening', score: averageFor([2, 4]), icon: Headphones, note: 'Listen & repeat · story details' },
    { title: 'Speaking fluency', score: averageFor([5]), icon: Mic, note: 'Open speaking · pace and delivery' },
    { title: 'Pronunciation accuracy', score: averageFor([1, 3]), icon: AudioLines, note: 'Read aloud · sentence builds' },
    { title: 'Grammar & situational', score: averageFor([6, 7]), icon: SpellCheck, note: 'Sentence correction · workplace decisions' },
    { title: 'Reading comprehension', score: averageFor([8]), icon: BookText, note: 'Inference · tone · trade-offs' },
  ]
  return (
    <main className="scorecard-shell">
      <header className="assessment-topbar score-topbar"><button className="back-button" onClick={onDashboard}><ArrowLeft size={17} /><span>Dashboard</span></button><div className="assessment-brand"><span className="brand-mark small">C</span><span>ASSESSMENT RESULTS</span></div><span className="mode-chip practice"><Award size={13} /> SCORECARD</span></header>
      <section className="scorecard-content">
        <div className="score-hero">
          <div className={`score-medallion ${detail.passed ? 'passed' : 'failed'}`}><span>{detail.score}</span><small>OUT OF 100</small></div>
          <div className="score-hero-copy"><div className="eyebrow compact">MOCK TEST {String(detail.testId).padStart(2, '0')} · {detail.mode.toUpperCase()} MODE</div><h1>{detail.passed ? 'Strong work.' : 'Keep building.'}</h1><p>{detail.complete ? 'You have completed this full-length mock test.' : 'This score reflects the questions you completed in this practice session.'}</p><span className={`result-status ${detail.passed ? 'pass' : 'fail'}`}>{detail.passed ? <CheckCircle2 size={15} /> : <Activity size={15} />}{detail.passed ? 'PASS' : 'NOT YET PASSING'} <i>·</i> {detail.passed ? '65% threshold met' : '65% needed to pass'}</span></div>
          <div className="result-date"><small>TEST DATE</small><strong>{new Date(detail.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</strong><small>{detail.difficulty}% difficulty</small></div>
        </div>
        <div className="section-title-row"><div><h2>Module breakdown</h2><p>Scores are based on your recorded responses.</p></div><button className="outline-button" onClick={onDashboard}><ArrowLeft size={15} /> Back to dashboard</button></div>
        <div className="score-breakdown">{scores.map((item) => { const Icon = item.icon; return <article className="breakdown-card" key={item.title}><div className="breakdown-heading"><span><Icon size={17} /></span><strong>{item.title}</strong></div><div className="breakdown-score">{item.score}<small>%</small></div><div className="breakdown-track"><span style={{ width: `${item.score}%` }} /></div><p>{item.note}</p></article> })}</div>
        <div className="review-section"><div className="section-title-row"><div><h2>Question-by-question review</h2><p>Compare the expected answer with your response and identify practice areas.</p></div><span className="review-count">{records.length} responses</span></div>
          {MODULES.map((module) => {
            const entries = records.filter((record) => record.module === module.id)
            if (!entries.length) return null
            const Icon = module.icon
            return <section className="review-module" key={module.id}><div className="review-module-head"><span className="module-nav-icon"><Icon size={16} /></span><h3>Module {module.id}: {module.title}</h3><span>{entries.length} {entries.length === 1 ? 'response' : 'responses'}</span></div>
              {entries.map((record) => <article className="review-question" key={`${module.id}-${record.question}`}><div className="review-question-meta"><strong>Question {String(record.question).padStart(2, '0')}</strong><span className={record.score >= 65 ? 'review-pass' : 'review-fail'}>{record.score}%</span></div>{record.questionPrompt && <p className="score-review-prompt">{record.questionPrompt}</p>}<div className="review-columns"><div><small>EXPECTED ANSWER</small><p>{record.expected}</p></div><div><small>YOUR RESPONSE</small><p>{record.response}</p></div></div>{record.explanation && <div className="review-extra"><strong>Why:</strong> {record.explanation}</div>}{record.wpm !== null && <div className="review-extra">Speech pace {record.wpm} WPM <span>·</span> {record.pauses} pauses <span>·</span> {record.fillers} filler words</div>}</article>)}
            </section>
          })}
        </div>
        <div className="scorecard-footer"><span><ShieldCheck size={16} /> Results are stored locally in your browser.</span><button className="primary-button" onClick={onDashboard}>Return to dashboard <ArrowRight size={16} /></button></div>
      </section>
    </main>
  )
}

export default App
