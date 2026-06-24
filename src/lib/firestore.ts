import {
  collection, doc, addDoc, setDoc, getDoc, getDocs,
  updateDoc, onSnapshot, serverTimestamp, query, orderBy,
  Timestamp, where, writeBatch
} from 'firebase/firestore'
import { db } from './firebase'
import type { QuizSet, Question, Submission, LeaderboardEntry, QuizResult, AnswerRecord } from '../types'

// 랜덤 6자리 코드 생성
function generateAccessCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

// ─── 퀴즈 세트 ───────────────────────────────────────────

export async function createQuizSet(
  data: Omit<QuizSet, 'id' | 'createdAt' | 'accessCode' | 'shareUrl'>,
  questions: Omit<Question, 'id'>[]
): Promise<string> {
  const accessCode = generateAccessCode()

  // Firestore batch write: 세트 + 문제를 원자적으로 저장
  const batch = writeBatch(db)

  // 퀴즈 세트 문서 (새 ID 미리 생성)
  const setRef = doc(collection(db, 'quizSets'))
  batch.set(setRef, {
    ...data,
    accessCode,
    createdAt: serverTimestamp(),
  })

  // 문제 문서들
  questions.forEach((q, i) => {
    const qRef = doc(db, 'quizSets', setRef.id, 'questions', `q${String(i + 1).padStart(2, '0')}`)
    batch.set(qRef, {
      ...q,
      id: `q${String(i + 1).padStart(2, '0')}`,
      order: i + 1,
      createdAt: serverTimestamp(),
    })
  })

  await batch.commit()
  return setRef.id
}

export async function getQuizSets(): Promise<QuizSet[]> {
  const snap = await getDocs(
    query(collection(db, 'quizSets'), orderBy('createdAt', 'desc'))
  )
  return snap.docs.map(d => ({
    id: d.id,
    ...d.data(),
    createdAt: (d.data().createdAt as Timestamp)?.toDate() || new Date(),
  })) as QuizSet[]
}

export async function getActiveQuizSets(): Promise<QuizSet[]> {
  // 복합 인덱스 없이도 동작하도록 where만 사용하고 JS에서 정렬
  const snap = await getDocs(
    query(collection(db, 'quizSets'), where('status', '==', 'active'))
  )
  return snap.docs
    .map(d => ({
      id: d.id,
      ...d.data(),
      createdAt: (d.data().createdAt as Timestamp)?.toDate() || new Date(),
    }) as QuizSet)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export async function getQuizSetByCode(code: string): Promise<QuizSet | null> {
  // where 쿼리 인덱스 문제 우회: active 세트 전체 조회 후 클라이언트 필터
  const snap = await getDocs(
    query(collection(db, 'quizSets'), where('status', '==', 'active'))
  )
  const upper = code.toUpperCase()
  const matched = snap.docs.find(d => d.data().accessCode === upper)
  if (!matched) return null
  return {
    id: matched.id,
    ...matched.data(),
    createdAt: (matched.data().createdAt as Timestamp)?.toDate() || new Date(),
  } as QuizSet
}

export async function updateQuizSetStatus(setId: string, status: 'draft' | 'active' | 'closed') {
  await updateDoc(doc(db, 'quizSets', setId), { status })
}

// ─── 문제 ────────────────────────────────────────────────

export async function getQuestions(setId: string): Promise<Question[]> {
  const snap = await getDocs(
    query(collection(db, 'quizSets', setId, 'questions'), orderBy('order'))
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() })) as Question[]
}

export async function updateQuestion(setId: string, questionId: string, data: Partial<Question>) {
  await updateDoc(doc(db, 'quizSets', setId, 'questions', questionId), data)
}

// ─── 퀴즈 제출 & 채점 ────────────────────────────────────

export async function submitQuiz(
  setId: string,
  nickname: string,
  department: string | null,
  userAnswers: { questionId: string; selectedAnswer: string; timeSpentMs: number }[]
): Promise<QuizResult> {
  const questions = await getQuestions(setId)
  const qMap = new Map(questions.map(q => [q.id, q]))

  const results = userAnswers.map(a => {
    const q = qMap.get(a.questionId)
    const isCorrect = q ? q.answer.trim() === a.selectedAnswer.trim() : false
    return {
      questionId: a.questionId,
      isCorrect,
      correctAnswer: q?.answer || '',
      explanation: q?.explanation || '',
      selectedAnswer: a.selectedAnswer,
    }
  })

  const score = results.filter(r => r.isCorrect).length
  const totalTimeMs = userAnswers.reduce((sum, a) => sum + a.timeSpentMs, 0)
  const answers: AnswerRecord[] = userAnswers.map((a, i) => ({
    questionId: a.questionId,
    selectedAnswer: a.selectedAnswer,
    isCorrect: results[i].isCorrect,
    timeSpentMs: a.timeSpentMs,
  }))

  const subRef = await addDoc(collection(db, 'quizSets', setId, 'submissions'), {
    nickname,
    department,
    score,
    totalQuestions: questions.length,
    totalTimeMs,
    submittedAt: serverTimestamp(),
    answers,
  })

  // 리더보드 업데이트
  const rank = await updateLeaderboard(setId, {
    nickname,
    department,
    score,
    totalTimeMs,
    submittedAt: new Date(),
  })

  return {
    submissionId: subRef.id,
    score,
    totalQuestions: questions.length,
    totalTimeMs,
    rank,
    results,
  }
}

// ─── 리더보드 ─────────────────────────────────────────────

async function updateLeaderboard(setId: string, entry: Omit<LeaderboardEntry, 'rank'>): Promise<number> {
  const lbRef = doc(db, 'leaderboards', setId)
  const lbSnap = await getDoc(lbRef)
  let rankings: Omit<LeaderboardEntry, 'rank'>[] = lbSnap.exists()
    ? (lbSnap.data().rankings || [])
    : []

  // 같은 닉네임 있으면 교체
  rankings = rankings.filter(r => r.nickname !== entry.nickname)
  rankings.push(entry)

  // 정렬: 점수 내림차순, 동점 시 시간 오름차순
  rankings.sort((a, b) => b.score - a.score || a.totalTimeMs - b.totalTimeMs)
  rankings = rankings.slice(0, 50)

  const ranked = rankings.map((r, i) => ({ ...r, rank: i + 1 }))
  await setDoc(lbRef, { rankings: ranked, updatedAt: serverTimestamp() })

  return ranked.find(r => r.nickname === entry.nickname)?.rank || 999
}

export function subscribeLeaderboard(
  setId: string,
  callback: (entries: LeaderboardEntry[]) => void
) {
  return onSnapshot(doc(db, 'leaderboards', setId), snap => {
    if (snap.exists()) {
      const data = snap.data()
      callback(
        (data.rankings || []).map((r: LeaderboardEntry & { submittedAt: Timestamp }) => ({
          ...r,
          submittedAt: r.submittedAt instanceof Timestamp ? r.submittedAt.toDate() : new Date(r.submittedAt),
        }))
      )
    } else {
      callback([])
    }
  })
}

export async function getSubmissions(setId: string): Promise<Submission[]> {
  const snap = await getDocs(
    query(collection(db, 'quizSets', setId, 'submissions'), orderBy('submittedAt', 'desc'))
  )
  return snap.docs.map(d => ({
    id: d.id,
    ...d.data(),
    submittedAt: (d.data().submittedAt as Timestamp)?.toDate() || new Date(),
  })) as Submission[]
}
