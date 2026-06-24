import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminStore } from '../../store/useStore'
import { getQuizSets, updateQuizSetStatus } from '../../lib/firestore'
import type { QuizSet } from '../../types'

const STATUS_LABEL = { draft: '초안', active: '공개', closed: '종료' }
const STATUS_COLOR = {
  draft: 'bg-gray-100 text-gray-600',
  active: 'bg-green-100 text-green-700',
  closed: 'bg-red-100 text-red-600',
}

export default function AdminDashboard() {
  const { logout } = useAdminStore()
  const navigate = useNavigate()
  const [sets, setSets] = useState<QuizSet[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const data = await getQuizSets()
    setSets(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const toggleStatus = async (set: QuizSet) => {
    const next = set.status === 'active' ? 'closed' : 'active'
    await updateQuizSetStatus(set.id, next)
    load()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 헤더 */}
      <div className="bg-blue-700 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎯</span>
          <h1 className="text-xl font-bold">관리자 대시보드</h1>
        </div>
        <button
          onClick={() => { logout(); navigate('/') }}
          className="text-sm bg-blue-600 hover:bg-blue-800 px-4 py-2 rounded-lg transition"
        >
          로그아웃
        </button>
      </div>

      <div className="max-w-3xl mx-auto p-6">
        {/* 새 퀴즈 생성 버튼 */}
        <button
          onClick={() => navigate('/admin/create')}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl text-lg mb-8 transition flex items-center justify-center gap-2 shadow-lg"
        >
          <span className="text-2xl">+</span> 새 퀴즈 세트 만들기
        </button>

        {/* 퀴즈 목록 */}
        <h2 className="text-lg font-bold text-gray-700 mb-4">퀴즈 세트 목록</h2>

        {loading ? (
          <div className="text-center py-12 text-gray-400">불러오는 중...</div>
        ) : sets.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl text-gray-400">
            <div className="text-5xl mb-4">📋</div>
            <p>아직 생성된 퀴즈 세트가 없습니다</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sets.map(set => (
              <div key={set.id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLOR[set.status]}`}>
                        {STATUS_LABEL[set.status]}
                      </span>
                      <span className="text-xs text-gray-400 font-mono bg-gray-100 px-2 py-0.5 rounded-full">
                        #{set.accessCode}
                      </span>
                    </div>
                    <h3 className="font-bold text-gray-800 text-lg">{set.title}</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      {set.settings.questionCount}문제 · {set.settings.difficulty === 'easy' ? '쉬움' : set.settings.difficulty === 'medium' ? '보통' : '어려움'} · {set.settings.timerSeconds}초/문제
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 ml-4">
                    <button
                      onClick={() => toggleStatus(set)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition ${
                        set.status === 'active'
                          ? 'bg-red-100 text-red-600 hover:bg-red-200'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                    >
                      {set.status === 'active' ? '비공개' : '공개'}
                    </button>
                    <button
                      onClick={() => navigate(`/admin/edit/${set.id}`)}
                      className="text-xs px-3 py-1.5 rounded-lg font-medium bg-yellow-50 text-yellow-700 hover:bg-yellow-100 transition"
                    >
                      ✏️ 수정
                    </button>
                    <button
                      onClick={() => navigate(`/leaderboard/${set.id}`)}
                      className="text-xs px-3 py-1.5 rounded-lg font-medium bg-blue-50 text-blue-600 hover:bg-blue-100 transition"
                    >
                      리더보드
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
