import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Home() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')

  const handleCodeEntry = (e: React.FormEvent) => {
    e.preventDefault()
    if (code.trim().length === 6) {
      navigate(`/quiz/nickname?code=${code.trim().toUpperCase()}`)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* 로고 */}
        <div className="text-center mb-10">
          <div className="text-7xl mb-4">🎯</div>
          <h1 className="text-4xl font-black text-white mb-2">AI 퀴즈</h1>
          <p className="text-blue-200 text-lg">KBS 사내 교육 퀴즈 프로그램</p>
        </div>

        {/* 코드 입력 */}
        <div className="bg-white rounded-3xl shadow-2xl p-8 mb-4">
          <h2 className="text-xl font-bold text-gray-800 mb-2 text-center">퀴즈 참여하기</h2>
          <p className="text-gray-500 text-sm text-center mb-6">교육담당자에게 받은 6자리 코드를 입력하세요</p>
          
          <form onSubmit={handleCodeEntry} className="space-y-4">
            <input
              type="text"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              placeholder="예: QUIZ01"
              maxLength={6}
              className="w-full px-4 py-4 text-center text-2xl font-mono tracking-[0.4em] border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-blue-500 uppercase"
            />
            <button
              type="submit"
              disabled={code.length !== 6}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl text-lg transition"
            >
              참여하기
            </button>
          </form>
        </div>

        {/* 퀴즈 목록 보기 */}
        <button
          onClick={() => navigate('/quiz/list')}
          className="w-full bg-white/10 hover:bg-white/20 text-white font-medium py-4 rounded-2xl transition mb-4"
        >
          📋 퀴즈 목록 보기
        </button>

        {/* 관리자 */}
        <button
          onClick={() => navigate('/admin/login')}
          className="w-full text-blue-300 hover:text-white text-sm py-2 transition"
        >
          🔐 관리자 페이지
        </button>
      </div>
    </div>
  )
}
