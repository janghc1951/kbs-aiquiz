import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { subscribeLeaderboard } from '../../lib/firestore'
import { useQuizStore } from '../../store/useStore'
import type { LeaderboardEntry } from '../../types'

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const sec = s % 60
  return m > 0 ? `${m}:${String(sec).padStart(2, '0')}` : `${sec}초`
}

const RANK_MEDAL = ['🥇', '🥈', '🥉']

export default function Leaderboard() {
  const { setId } = useParams<{ setId: string }>()
  const navigate = useNavigate()
  const { nickname } = useQuizStore()
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])

  useEffect(() => {
    if (!setId) return
    const unsub = subscribeLeaderboard(setId, setEntries)
    return () => unsub()
  }, [setId])

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-6 py-5 text-center">
        <h1 className="text-2xl font-black">🏆 리더보드</h1>
        {entries.length > 0 && (
          <p className="text-yellow-100 text-sm mt-1">{entries.length}명 참여 중</p>
        )}
      </div>

      <div className="max-w-2xl mx-auto p-4">
        {entries.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-5xl mb-4">🏆</div>
            <p>아직 참여자가 없습니다</p>
          </div>
        ) : (
          <div className="space-y-2 mt-4">
            {entries.map((entry, i) => {
              const isMe = entry.nickname === nickname
              return (
                <div
                  key={i}
                  className={`flex items-center gap-4 px-5 py-4 rounded-2xl shadow-sm ${
                    isMe
                      ? 'bg-blue-600 text-white'
                      : i < 3
                      ? 'bg-white border-2 border-yellow-200'
                      : 'bg-white'
                  }`}
                >
                  <div className="w-10 text-center text-xl font-black flex-shrink-0">
                    {i < 3 ? RANK_MEDAL[i] : <span className={isMe ? 'text-blue-100' : 'text-gray-400'}>{i + 1}</span>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`font-bold truncate ${isMe ? 'text-white' : 'text-gray-800'}`}>
                      {entry.nickname}
                      {isMe && <span className="ml-1 text-xs bg-blue-500 px-1.5 py-0.5 rounded-full">나</span>}
                    </p>
                    {entry.department && (
                      <p className={`text-xs truncate ${isMe ? 'text-blue-200' : 'text-gray-400'}`}>{entry.department}</p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={`font-black text-lg ${isMe ? 'text-white' : 'text-gray-800'}`}>{entry.score}점</p>
                    <p className={`text-xs ${isMe ? 'text-blue-200' : 'text-gray-400'}`}>{formatTime(entry.totalTimeMs)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <button
          onClick={() => navigate('/')}
          className="w-full mt-8 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-4 rounded-2xl transition"
        >
          홈으로 돌아가기
        </button>
      </div>
    </div>
  )
}
