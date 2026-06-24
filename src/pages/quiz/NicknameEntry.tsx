import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuizStore } from '../../store/useStore'

export default function NicknameEntry() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const code = searchParams.get('code') || ''
  const setId = searchParams.get('setId') || ''

  const [nickname, setNickname] = useState('')
  const [department, setDepartment] = useState('')
  const [error, setError] = useState('')
  const { setParticipant } = useQuizStore()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (nickname.trim().length < 2) {
      setError('닉네임은 최소 2자 이상이어야 합니다.')
      return
    }
    if (nickname.trim().length > 10) {
      setError('닉네임은 최대 10자까지 입력 가능합니다.')
      return
    }
    setParticipant(nickname.trim(), department.trim())
    
    if (setId) {
      navigate(`/quiz/play/${setId}`)
    } else if (code) {
      navigate(`/quiz/list?code=${code}`)
    } else {
      navigate('/quiz/list')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 to-indigo-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">👤</div>
          <h1 className="text-2xl font-bold text-gray-800">닉네임 입력</h1>
          <p className="text-gray-500 mt-2 text-sm">리더보드에 표시될 이름을 입력하세요</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">닉네임 *</label>
            <input
              type="text"
              value={nickname}
              onChange={e => { setNickname(e.target.value); setError('') }}
              placeholder="2~10자 입력"
              maxLength={10}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 text-lg"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">부서/팀 (선택)</label>
            <input
              type="text"
              value={department}
              onChange={e => setDepartment(e.target.value)}
              placeholder="예: 인사팀, 개발팀"
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
          </div>

          {error && <p className="text-red-500 text-sm bg-red-50 p-3 rounded-xl">{error}</p>}

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl text-lg transition mt-4"
          >
            시작하기 🚀
          </button>
        </form>
      </div>
    </div>
  )
}
