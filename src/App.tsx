import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAdminStore } from './store/useStore'

import Home from './pages/Home'
import AdminLogin from './pages/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard'
import CreateQuiz from './pages/admin/CreateQuiz'
import EditQuiz from './pages/admin/EditQuiz'
import AdminRoute from './components/AdminRoute'
import NicknameEntry from './pages/quiz/NicknameEntry'
import QuizList from './pages/quiz/QuizList'
import QuizPlay from './pages/quiz/QuizPlay'
import QuizResult from './pages/quiz/QuizResult'
import Leaderboard from './pages/quiz/Leaderboard'

export default function App() {
  const { checkSession } = useAdminStore()

  useEffect(() => {
    checkSession()
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        {/* 공통 */}
        <Route path="/" element={<Home />} />
        <Route path="/leaderboard/:setId" element={<Leaderboard />} />

        {/* 관리자 */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={
          <AdminRoute><AdminDashboard /></AdminRoute>
        } />
        <Route path="/admin/create" element={
          <AdminRoute><CreateQuiz /></AdminRoute>
        } />
        <Route path="/admin/edit/:setId" element={
          <AdminRoute><EditQuiz /></AdminRoute>
        } />

        {/* 임직원 */}
        <Route path="/quiz/nickname" element={<NicknameEntry />} />
        <Route path="/quiz/list" element={<QuizList />} />
        <Route path="/quiz/play/:setId" element={<QuizPlay />} />
        <Route path="/quiz/result" element={<QuizResult />} />

        {/* 폴백 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
