import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getActiveQuizSets, getQuizSetByCode } from '../../lib/firestore'
import { useQuizStore } from '../../store/useStore'
import type { QuizSet } from '../../types'

export default function QuizList() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const code = searchParams.get('code') || ''
  const { nickname } = useQuizStore()
  const [sets, setSets] = useState<QuizSet[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!nickname) {
      navigate('/quiz/nickname')
      return
    }
    load()
  }, [])

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      if (code) {
        const found = await getQuizSetByCode(code)
        if (found && found.status === 'active') {
          // 코드로 직접 진입 시 바로 플레이
          navigate(`/quiz/play/${found.id}`)
          return
        } else {
          setError(`코드 "${code}"에 해당하는 활성 퀴즈를 찾을 수 없습니다.`)
        }
      }
      const data = await getActiveQuizSets()
      setSets(data)
    } catch {
      setError('퀴즈 목록을 불러오는 중 오류가 발생했습니다.')
    }
    setLoading(false)
  }

  const diffLabel = (d: string) => ({ easy: '쉬움', medium: '보통', hard: '어려움' })[d] || d

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-blue-700 text-white px-6 py-4">
        <h1 className="text-xl font-bold text-center">📋 퀴즈 목록</h1>
        <p className="text-blue-200 text-sm text-center mt-1">안녕하세요, {nickname}님!</p>
      </div>

      <div className="max-w-2xl mx-auto p-6">
        {loading ? (
          <div className="text-center py-20 text-gray-400">불러오는 중...</div>
        ) : error ? (
          <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-center">{error}</div>
        ) : sets.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-4">🔍</div>
            <p>현재 참여 가능한 퀴즈가 없습니다</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sets.map(set => (
              <div
                key={set.id}
                className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition"
                onClick={() => navigate(`/quiz/play/${set.id}`)}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-800 text-lg mb-1">{set.title}</h3>
                    <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                      <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded-lg font-medium">
                        {set.settings.questionCount}문제
                      </span>
                      <span className="bg-yellow-50 text-yellow-600 px-2 py-1 rounded-lg font-medium">
                        {diffLabel(set.settings.difficulty)}
                      </span>
                      <span className="bg-purple-50 text-purple-600 px-2 py-1 rounded-lg font-medium">
                        ⏱ {set.settings.timerSeconds}초/문제
                      </span>
                    </div>
                  </div>
                  <div className="text-blue-600 text-2xl ml-4">▶</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
