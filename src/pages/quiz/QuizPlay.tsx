import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getQuestions } from '../../lib/firestore'
import { db } from '../../lib/firebase'
import { doc, getDoc } from 'firebase/firestore'
import { useQuizStore } from '../../store/useStore'
import { submitQuiz } from '../../lib/firestore'
import type { Question, QuizSet } from '../../types'

export default function QuizPlay() {
  const { setId } = useParams<{ setId: string }>()
  const navigate = useNavigate()
  const { nickname, department, setQuizResult } = useQuizStore()

  const [quizSet, setQuizSet] = useState<QuizSet | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<{ questionId: string; selectedAnswer: string; timeSpentMs: number }[]>([])
  const [timeLeft, setTimeLeft] = useState(30)
  const [questionStartTime, setQuestionStartTime] = useState(Date.now())
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showTimeout, setShowTimeout] = useState(false)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)

  useEffect(() => {
    if (!nickname) { navigate('/quiz/nickname'); return }
    if (!setId) return
    loadData()
  }, [setId])

  const loadData = async () => {
    const setSnap = await getDoc(doc(db, 'quizSets', setId!))
    if (!setSnap.exists()) { navigate('/quiz/list'); return }
    const qs = { id: setSnap.id, ...setSnap.data() } as QuizSet
    setQuizSet(qs)
    const qList = await getQuestions(setId!)
    setQuestions(qList)
    setTimeLeft(qs.settings.timerSeconds)
    setQuestionStartTime(Date.now())
    setLoading(false)
  }

  const handleAnswer = useCallback((answer: string) => {
    if (selectedAnswer !== null) return
    setSelectedAnswer(answer)
    const timeSpentMs = Date.now() - questionStartTime
    const q = questions[currentIdx]
    const newAnswers = [...answers, { questionId: q.id, selectedAnswer: answer, timeSpentMs }]
    setAnswers(newAnswers)

    setTimeout(() => {
      goNext(newAnswers)
    }, 500)
  }, [selectedAnswer, questionStartTime, questions, currentIdx, answers])

  const goNext = useCallback(async (currentAnswers: typeof answers) => {
    setSelectedAnswer(null)
    if (currentIdx + 1 >= questions.length) {
      await finishQuiz(currentAnswers)
    } else {
      setCurrentIdx(i => i + 1)
      setTimeLeft(quizSet!.settings.timerSeconds)
      setQuestionStartTime(Date.now())
    }
  }, [currentIdx, questions.length, quizSet])

  const finishQuiz = async (finalAnswers: typeof answers) => {
    setSubmitting(true)
    try {
      const result = await submitQuiz(setId!, nickname, department || null, finalAnswers)
      setQuizResult(result)
      navigate(`/quiz/result`)
    } catch (e) {
      console.error(e)
      navigate('/quiz/list')
    }
  }

  // 타이머
  useEffect(() => {
    if (loading || submitting || questions.length === 0) return
    if (timeLeft <= 0) {
      // 시간 초과
      setShowTimeout(true)
      const q = questions[currentIdx]
      const newAnswers = [...answers, { questionId: q.id, selectedAnswer: '', timeSpentMs: (quizSet?.settings.timerSeconds || 30) * 1000 }]
      setAnswers(newAnswers)
      setTimeout(() => {
        setShowTimeout(false)
        goNext(newAnswers)
      }, 800)
      return
    }
    const timer = setTimeout(() => setTimeLeft(t => t - 1), 1000)
    return () => clearTimeout(timer)
  }, [timeLeft, loading, submitting, questions, currentIdx])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">퀴즈 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (!quizSet) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-gray-500">퀴즈를 찾을 수 없습니다.</p>
        <button onClick={() => navigate('/quiz/list')} className="text-blue-600 underline">목록으로</button>
      </div>
    )
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="text-5xl">⚠️</div>
        <p className="text-lg font-bold text-gray-700">이 퀴즈에 문제가 없습니다</p>
        <p className="text-sm text-gray-400">관리자가 퀴즈를 다시 생성해야 합니다.<br/>(기존 퀴즈 세트의 문제 저장이 완료되지 않았습니다)</p>
        <button onClick={() => navigate('/quiz/list')} className="mt-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-bold">목록으로 돌아가기</button>
      </div>
    )
  }

  const q = questions[currentIdx]
  const timerMax = quizSet.settings.timerSeconds
  const timerPct = (timeLeft / timerMax) * 100
  const timerColor = timerPct > 50 ? 'text-green-500' : timerPct > 10 ? 'text-yellow-500' : 'text-red-500'
  const timerBgColor = timerPct > 50 ? 'bg-green-500' : timerPct > 10 ? 'bg-yellow-500' : 'bg-red-500'
  const isUrgent = timerPct <= 10

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* 상단 진행 바 */}
      <div className="bg-white shadow-sm px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-600">
              {currentIdx + 1} / {questions.length}
            </span>
            {/* 타이머 */}
            <div className={`flex items-center gap-1 font-black text-2xl ${timerColor} ${isUrgent ? 'animate-shake' : ''}`}>
              <span>⏱</span>
              <span>{timeLeft}</span>
            </div>
          </div>
          {/* 진행 바 */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="h-2 rounded-full transition-all duration-300 bg-blue-500"
              style={{ width: `${((currentIdx) / questions.length) * 100}%` }}
            />
          </div>
          {/* 타이머 바 */}
          <div className="w-full bg-gray-100 rounded-full h-1.5 mt-1">
            <div
              className={`h-1.5 rounded-full transition-all duration-1000 ${timerBgColor}`}
              style={{ width: `${timerPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 시간 초과 오버레이 */}
      {showTimeout && (
        <div className="fixed inset-0 bg-red-600/80 flex items-center justify-center z-50">
          <div className="bg-white rounded-3xl px-12 py-8 text-center">
            <div className="text-5xl mb-3">⏰</div>
            <p className="text-2xl font-black text-red-600">시간 초과!</p>
          </div>
        </div>
      )}

      {/* 문제 영역 */}
      <div className="flex-1 flex flex-col max-w-2xl mx-auto w-full p-4">
        <div className="bg-white rounded-2xl p-6 shadow-sm mb-4 mt-4">
          <p className="text-lg font-bold text-gray-800 leading-relaxed">{q.question}</p>
        </div>

        {/* 선택지 */}
        <div className="space-y-3">
          {q.options.map((opt, i) => {
            const isSelected = selectedAnswer === opt
            return (
              <button
                key={i}
                onClick={() => handleAnswer(opt)}
                disabled={selectedAnswer !== null}
                className={`w-full text-left px-5 py-4 rounded-2xl border-2 font-medium transition-all ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50 text-blue-700 scale-[0.99]'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:bg-blue-50'
                }`}
              >
                <span className="font-bold mr-3 text-gray-400">{i + 1}</span>
                {opt}
              </button>
            )
          })}
        </div>

        {/* 단답형 */}
        {q.type === 'short' && (
          <ShortAnswerInput onSubmit={handleAnswer} disabled={selectedAnswer !== null} />
        )}
      </div>

      {submitting && (
        <div className="fixed inset-0 bg-white/80 flex items-center justify-center z-50">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="font-bold text-gray-700">결과 계산 중...</p>
          </div>
        </div>
      )}
    </div>
  )
}

function ShortAnswerInput({ onSubmit, disabled }: { onSubmit: (v: string) => void; disabled: boolean }) {
  const [val, setVal] = useState('')
  return (
    <form onSubmit={e => { e.preventDefault(); if (val.trim()) onSubmit(val.trim()) }} className="mt-4">
      <input
        type="text"
        value={val}
        onChange={e => setVal(e.target.value)}
        disabled={disabled}
        placeholder="답을 입력하세요"
        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 text-lg"
      />
      <button
        type="submit"
        disabled={disabled || !val.trim()}
        className="w-full mt-3 bg-blue-600 disabled:bg-gray-300 text-white font-bold py-3 rounded-xl transition"
      >
        제출
      </button>
    </form>
  )
}
