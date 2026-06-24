import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { getQuestions, updateQuestion } from '../../lib/firestore'
import type { QuizSet, Question, QuizSettings } from '../../types'

export default function EditQuiz() {
  const { setId } = useParams<{ setId: string }>()
  const navigate = useNavigate()

  const [quizSet, setQuizSet] = useState<QuizSet | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [title, setTitle] = useState('')
  const [settings, setSettings] = useState<QuizSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    load()
  }, [setId])

  const load = async () => {
    if (!setId) return
    setLoading(true)
    const snap = await getDoc(doc(db, 'quizSets', setId))
    if (!snap.exists()) { navigate('/admin/dashboard'); return }
    const data = { id: snap.id, ...snap.data() } as QuizSet
    setQuizSet(data)
    setTitle(data.title)
    setSettings(data.settings)
    const qs = await getQuestions(setId)
    setQuestions(qs)
    setLoading(false)
  }

  const handleSaveSet = async () => {
    if (!setId || !settings) return
    setSaving(true)
    setError('')
    try {
      await updateDoc(doc(db, 'quizSets', setId), {
        title,
        settings,
        updatedAt: serverTimestamp(),
      })
      setSuccess('퀴즈 설정이 저장되었습니다.')
      setTimeout(() => setSuccess(''), 2000)
    } catch (e) {
      setError('저장에 실패했습니다. Firestore 규칙을 확인하세요.')
    }
    setSaving(false)
  }

  const handleUpdateQuestion = async (q: Question) => {
    if (!setId) return
    try {
      await updateQuestion(setId, q.id, {
        question: q.question,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
      })
      setSuccess(`Q${q.order} 저장 완료`)
      setTimeout(() => setSuccess(''), 1500)
    } catch {
      setError('문제 저장 실패')
    }
  }

  const updateQ = (idx: number, field: keyof Question, value: string | string[]) => {
    setQuestions(prev => prev.map((q, i) => i === idx ? { ...q, [field]: value } : q))
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!quizSet || !settings) return null

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-blue-700 text-white px-6 py-4 flex items-center gap-3 sticky top-0 z-10">
        <button onClick={() => navigate('/admin/dashboard')} className="text-blue-200 hover:text-white text-xl">←</button>
        <h1 className="text-xl font-bold flex-1 truncate">✏️ 퀴즈 수정</h1>
        {success && <span className="text-green-300 text-sm font-medium">{success}</span>}
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-6">
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm">{error}</div>
        )}

        {/* 기본 설정 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <h2 className="font-bold text-gray-700 mb-4">기본 설정</h2>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-600 mb-1 block">퀴즈 제목</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-600 mb-2 block">난이도</label>
              <div className="flex gap-2">
                {[['easy', '쉬움'], ['medium', '보통'], ['hard', '어려움']].map(([v, l]) => (
                  <button
                    key={v}
                    onClick={() => setSettings(s => s ? { ...s, difficulty: v as QuizSettings['difficulty'] } : s)}
                    className={`flex-1 py-2 rounded-xl font-medium text-sm transition ${
                      settings.difficulty === v ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-600 mb-2 block">문제당 타이머</label>
              <div className="flex gap-2 flex-wrap">
                {[15, 30, 60, 90].map(n => (
                  <button
                    key={n}
                    onClick={() => setSettings(s => s ? { ...s, timerSeconds: n } : s)}
                    className={`px-4 py-2 rounded-xl font-medium transition ${
                      settings.timerSeconds === n ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {n}초
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-600 mb-2 block">재도전 허용</label>
              <div className="flex gap-2">
                {[[null, '무제한'], [1, '1회'], [3, '3회']].map(([v, l]) => (
                  <button
                    key={String(v)}
                    onClick={() => setSettings(s => s ? { ...s, retryLimit: v as null | number } : s)}
                    className={`flex-1 py-2 rounded-xl font-medium text-sm transition ${
                      settings.retryLimit === v ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleSaveSet}
            disabled={saving}
            className="w-full mt-5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-bold py-3 rounded-xl transition"
          >
            {saving ? '저장 중...' : '설정 저장'}
          </button>
        </div>

        {/* 문제 수정 */}
        <div>
          <h2 className="font-bold text-gray-700 mb-3">문제 수정 ({questions.length}개)</h2>
          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div key={q.id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <span className="bg-blue-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg">Q{q.order}</span>
                  <button
                    onClick={() => handleUpdateQuestion(q)}
                    className="text-xs bg-green-100 text-green-700 hover:bg-green-200 px-3 py-1.5 rounded-lg font-medium transition"
                  >
                    저장
                  </button>
                </div>

                <textarea
                  value={q.question}
                  onChange={e => updateQ(idx, 'question', e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 mb-3"
                  rows={2}
                  placeholder="문제 내용"
                />

                {q.options.length > 0 && (
                  <div className="space-y-1.5 mb-3">
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 ${
                          opt === q.answer ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'
                        }`}>{oi + 1}</span>
                        <input
                          type="text"
                          value={opt}
                          onChange={e => {
                            const newOpts = [...q.options]
                            newOpts[oi] = e.target.value
                            updateQ(idx, 'options', newOpts)
                          }}
                          className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="bg-green-50 rounded-xl p-3 mb-2">
                  <p className="text-xs font-bold text-green-700 mb-1">정답</p>
                  <input
                    type="text"
                    value={q.answer}
                    onChange={e => updateQ(idx, 'answer', e.target.value)}
                    className="w-full border border-green-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none"
                  />
                </div>

                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs font-bold text-gray-500 mb-1">해설</p>
                  <textarea
                    value={q.explanation}
                    onChange={e => updateQ(idx, 'explanation', e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm resize-none focus:outline-none"
                    rows={2}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
