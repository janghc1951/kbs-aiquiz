import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { generateQuestions } from '../../lib/openai'
import { createQuizSet } from '../../lib/firestore'
import type { Question, QuizSettings } from '../../types'

type Step = 'settings' | 'generating' | 'review'

const DEFAULT_SETTINGS: QuizSettings = {
  questionCount: 10,
  difficulty: 'medium',
  questionType: 'multiple',
  timerSeconds: 30,
  retryLimit: null,
}

export default function CreateQuiz() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('settings')
  const [title, setTitle] = useState('')
  const [inputType, setInputType] = useState<'topic' | 'text'>('topic')
  const [content, setContent] = useState('')
  const [settings, setSettings] = useState<QuizSettings>(DEFAULT_SETTINGS)
  const [questions, setQuestions] = useState<Omit<Question, 'id'>[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleGenerate = async () => {
    if (!title.trim()) { setError('퀴즈 제목을 입력해주세요.'); return }
    if (!content.trim()) { setError('주제 또는 내용을 입력해주세요.'); return }
    setError('')
    setStep('generating')

    try {
      const generated = await generateQuestions(content, settings)
      setQuestions(generated)
      setStep('review')
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      console.error('[문제 생성 오류]', e)
      setError(`문제 생성 실패: ${msg}`)
      setStep('settings')
    }
  }

  const handleSave = async (status: 'draft' | 'active') => {
    setSaving(true)
    try {
      await createQuizSet(
        { title, description: content.slice(0, 100), status, settings },
        questions
      )
      navigate('/admin/dashboard')
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      console.error('[저장 오류]', e)
      setError(`저장 실패: ${msg}\n\nFirebase 콘솔에서 Firestore 보안 규칙을 확인해주세요.`)
      setSaving(false)
    }
  }

  const updateQuestion = (idx: number, field: keyof Omit<Question, 'id'>, value: string | string[]) => {
    setQuestions(prev => prev.map((q, i) => i === idx ? { ...q, [field]: value } : q))
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-blue-700 text-white px-6 py-4 flex items-center gap-3">
        <button onClick={() => navigate('/admin/dashboard')} className="text-blue-200 hover:text-white">←</button>
        <h1 className="text-xl font-bold">새 퀴즈 세트 만들기</h1>
      </div>

      <div className="max-w-2xl mx-auto p-6">
        {/* Step: 설정 */}
        {step === 'settings' && (
          <div className="space-y-6">
            {/* 제목 */}
            <div className="bg-white rounded-2xl p-5 shadow-sm">
              <label className="block text-sm font-bold text-gray-700 mb-2">퀴즈 제목 *</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="예: 개인정보보호 교육 퀴즈"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* 입력 방식 */}
            <div className="bg-white rounded-2xl p-5 shadow-sm">
              <label className="block text-sm font-bold text-gray-700 mb-3">입력 방식</label>
              <div className="flex gap-3 mb-4">
                {(['topic', 'text'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setInputType(t)}
                    className={`flex-1 py-2 rounded-xl font-medium transition ${
                      inputType === t ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {t === 'topic' ? '📌 주제 입력' : '📝 본문 붙여넣기'}
                  </button>
                ))}
              </div>
              <textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder={inputType === 'topic'
                  ? '퀴즈 주제를 입력하세요\n예: 사내 개인정보보호 정책 및 보안 규정'
                  : '퀴즈로 만들 교육 텍스트를 붙여넣으세요 (최대 3000자 권장)'}
                rows={5}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            {/* 문제 설정 */}
            <div className="bg-white rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-700">문제 설정</h3>

              <div>
                <label className="text-sm text-gray-600 mb-2 block">문제 수</label>
                <div className="flex gap-2">
                  {[5, 10, 20].map(n => (
                    <button
                      key={n}
                      onClick={() => setSettings(s => ({ ...s, questionCount: n }))}
                      className={`flex-1 py-2 rounded-xl font-medium transition ${
                        settings.questionCount === n ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {n}문제
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-600 mb-2 block">난이도</label>
                <div className="flex gap-2">
                  {[['easy', '쉬움 😊'], ['medium', '보통 😐'], ['hard', '어려움 😤']] .map(([v, l]) => (
                    <button
                      key={v}
                      onClick={() => setSettings(s => ({ ...s, difficulty: v as QuizSettings['difficulty'] }))}
                      className={`flex-1 py-2 rounded-xl font-medium text-sm transition ${
                        settings.difficulty === v ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-600 mb-2 block">문제당 타이머</label>
                <div className="flex gap-2 flex-wrap">
                  {[15, 30, 60, 90].map(n => (
                    <button
                      key={n}
                      onClick={() => setSettings(s => ({ ...s, timerSeconds: n }))}
                      className={`px-4 py-2 rounded-xl font-medium transition ${
                        settings.timerSeconds === n ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {n}초
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-600 mb-2 block">재도전 허용</label>
                <div className="flex gap-2">
                  {[[null, '무제한'], [1, '1회'], [3, '3회']] .map(([v, l]) => (
                    <button
                      key={String(v)}
                      onClick={() => setSettings(s => ({ ...s, retryLimit: v as null | number }))}
                      className={`flex-1 py-2 rounded-xl font-medium transition ${
                        settings.retryLimit === v ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {error && <p className="text-red-500 text-sm bg-red-50 p-3 rounded-xl whitespace-pre-line">{error}</p>}

            <button
              onClick={handleGenerate}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl text-lg transition shadow-lg"
            >
              🤖 AI로 문제 생성하기
            </button>
          </div>
        )}

        {/* Step: 생성 중 */}
        {step === 'generating' && (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-6" />
            <p className="text-xl font-bold text-gray-700">AI가 문제를 생성하고 있습니다...</p>
            <p className="text-gray-500 mt-2">최대 30초 정도 소요될 수 있습니다</p>
          </div>
        )}

        {/* Step: 검토 */}
        {step === 'review' && (
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-blue-700 font-medium">
              ✅ {questions.length}개 문제가 생성되었습니다. 내용을 확인하고 저장하세요.
            </div>

            {questions.map((q, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 mb-3">
                  <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-lg">Q{idx + 1}</span>
                </div>
                <textarea
                  value={q.question}
                  onChange={e => updateQuestion(idx, 'question', e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 mb-3"
                  rows={2}
                />
                {q.options.map((opt, oi) => (
                  <div key={oi} className="flex items-center gap-2 mb-1">
                    <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 ${
                      opt === q.answer ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'
                    }`}>{oi + 1}</span>
                    <input
                      type="text"
                      value={opt}
                      onChange={e => {
                        const newOpts = [...q.options]
                        newOpts[oi] = e.target.value
                        updateQuestion(idx, 'options', newOpts)
                      }}
                      className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                    />
                  </div>
                ))}
                <div className="mt-3 bg-green-50 rounded-xl p-3">
                  <p className="text-xs font-bold text-green-700 mb-1">정답</p>
                  <input
                    type="text"
                    value={q.answer}
                    onChange={e => updateQuestion(idx, 'answer', e.target.value)}
                    className="w-full border border-green-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none"
                  />
                </div>
                <div className="mt-2 bg-gray-50 rounded-xl p-3">
                  <p className="text-xs font-bold text-gray-500 mb-1">해설</p>
                  <textarea
                    value={q.explanation}
                    onChange={e => updateQuestion(idx, 'explanation', e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm resize-none focus:outline-none"
                    rows={2}
                  />
                </div>
              </div>
            ))}

            {error && <p className="text-red-500 text-sm bg-red-50 p-3 rounded-xl">{error}</p>}

            <div className="flex gap-3">
              <button
                onClick={() => handleSave('draft')}
                disabled={saving}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-4 rounded-2xl transition"
              >
                초안 저장
              </button>
              <button
                onClick={() => handleSave('active')}
                disabled={saving}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl transition shadow-lg"
              >
                {saving ? '저장 중...' : '공개 저장'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
