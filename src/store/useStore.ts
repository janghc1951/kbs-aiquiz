import { create } from 'zustand'
import type { Question, QuizSet, QuizResult } from '../types'

interface QuizSessionState {
  // 참여자 정보
  nickname: string
  department: string
  setParticipant: (nickname: string, department: string) => void

  // 현재 진행 중인 퀴즈
  currentSetId: string | null
  currentQuizSet: QuizSet | null
  questions: Question[]
  currentQuestionIndex: number
  answers: { questionId: string; selectedAnswer: string; timeSpentMs: number }[]

  // 퀴즈 시작
  startQuiz: (setId: string, quizSet: QuizSet, questions: Question[]) => void

  // 답변 제출
  submitAnswer: (questionId: string, selectedAnswer: string, timeSpentMs: number) => void

  // 다음 문제
  nextQuestion: () => void

  // 퀴즈 결과
  quizResult: QuizResult | null
  setQuizResult: (result: QuizResult) => void

  // 퀴즈 리셋
  resetQuiz: () => void
}

export const useQuizStore = create<QuizSessionState>((set) => ({
  nickname: '',
  department: '',
  setParticipant: (nickname, department) => set({ nickname, department }),

  currentSetId: null,
  currentQuizSet: null,
  questions: [],
  currentQuestionIndex: 0,
  answers: [],

  startQuiz: (setId, quizSet, questions) =>
    set({
      currentSetId: setId,
      currentQuizSet: quizSet,
      questions,
      currentQuestionIndex: 0,
      answers: [],
      quizResult: null,
    }),

  submitAnswer: (questionId, selectedAnswer, timeSpentMs) =>
    set(state => ({
      answers: [...state.answers, { questionId, selectedAnswer, timeSpentMs }],
    })),

  nextQuestion: () =>
    set(state => ({ currentQuestionIndex: state.currentQuestionIndex + 1 })),

  quizResult: null,
  setQuizResult: (result) => set({ quizResult: result }),

  resetQuiz: () =>
    set({
      currentSetId: null,
      currentQuizSet: null,
      questions: [],
      currentQuestionIndex: 0,
      answers: [],
      quizResult: null,
    }),
}))

// 관리자 스토어
interface AdminState {
  isAdmin: boolean
  login: (password: string) => boolean
  logout: () => void
  checkSession: () => void
}

export const useAdminStore = create<AdminState>((set) => ({
  isAdmin: false,
  login: (password) => {
    const correct = import.meta.env.VITE_ADMIN_PASSWORD || 'admin1234'
    if (password === correct) {
      sessionStorage.setItem('isAdmin', 'true')
      set({ isAdmin: true })
      return true
    }
    return false
  },
  logout: () => {
    sessionStorage.removeItem('isAdmin')
    set({ isAdmin: false })
  },
  checkSession: () => {
    const isAdmin = sessionStorage.getItem('isAdmin') === 'true'
    set({ isAdmin })
  },
}))
