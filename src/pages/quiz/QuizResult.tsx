import { useNavigate } from 'react-router-dom'
import { useQuizStore } from '../../store/useStore'

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const sec = s % 60
  return m > 0 ? `${m}분 ${sec}초` : `${sec}초`
}

export default function QuizResult() {
  const navigate = useNavigate()
  const { quizResult, currentSetId, nickname } = useQuizStore()

  if (!quizResult) {
    navigate('/')
    return null
  }

  const { score, totalQuestions, totalTimeMs, rank, results } = quizResult
  const pct = Math.round((score / totalQuestions) * 100)

  const emoji = pct === 100 ? '🏆' : pct >= 80 ? '🎉' : pct >= 60 ? '👍' : pct >= 40 ? '😅' : '💪'
  const msg = pct === 100 ? '완벽해요!' : pct >= 80 ? '훌륭해요!' : pct >= 60 ? '잘 했어요!' : pct >= 40 ? '조금 더 노력해봐요!' : '다시 도전해봐요!'

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      {/* 상단 결과 요약 */}
      <div className="bg-gradient-to-br from-blue-700 to-indigo-800 text-white px-6 pt-10 pb-16 text-center">
        <div className="text-6xl mb-3">{emoji}</div>
        <p className="text-blue-200 mb-1">{nickname}님의 결과</p>
        <h1 className="text-5xl font-black mb-1">
          {score}<span className="text-2xl text-blue-200">/{totalQuestions}</span>
        </h1>
        <p className="text-blue-200 text-lg">{pct}점 · {msg}</p>

        <div className="flex justify-center gap-8 mt-6">
          <div className="text-center">
            <p className="text-2xl font-bold">{formatTime(totalTimeMs)}</p>
            <p className="text-blue-300 text-sm">총 소요 시간</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">#{rank}위</p>
            <p className="text-blue-300 text-sm">현재 순위</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 -mt-6">
        {/* 버튼 */}
        <div className="flex gap-3 mb-6">
          {currentSetId && (
            <button
              onClick={() => navigate(`/leaderboard/${currentSetId}`)}
              className="flex-1 bg-white hover:bg-gray-50 text-blue-600 font-bold py-4 rounded-2xl shadow-md transition border border-gray-200"
            >
              🏆 리더보드
            </button>
          )}
          <button
            onClick={() => navigate('/')}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl shadow-md transition"
          >
            홈으로
          </button>
        </div>

        {/* 문제별 결과 */}
        <h2 className="text-lg font-bold text-gray-700 mb-4">문제별 결과</h2>
        <div className="space-y-4">
          {results.map((r, i) => (
            <div
              key={r.questionId}
              className={`bg-white rounded-2xl p-5 shadow-sm border-l-4 ${r.isCorrect ? 'border-green-500' : 'border-red-500'}`}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className={`text-sm font-bold px-2 py-0.5 rounded-full ${r.isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                  {r.isCorrect ? '✓ 정답' : '✗ 오답'}
                </span>
                <span className="text-xs text-gray-400">Q{i + 1}</span>
              </div>

              {!r.isCorrect && (
                <div className="space-y-1 text-sm mb-3">
                  <p className="text-red-600">내 답: <span className="font-medium">{r.selectedAnswer || '(미답변)'}</span></p>
                  <p className="text-green-700">정답: <span className="font-medium">{r.correctAnswer}</span></p>
                </div>
              )}

              {r.explanation && (
                <div className="bg-gray-50 rounded-xl p-3 text-sm text-gray-600 mt-2">
                  <span className="font-medium text-gray-700">💡 해설</span>
                  <p className="mt-1">{r.explanation}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
