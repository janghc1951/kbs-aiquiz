import { Navigate } from 'react-router-dom'
import { useAdminStore } from '../store/useStore'

export default function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAdminStore()
  return isAdmin ? <>{children}</> : <Navigate to="/admin/login" replace />
}
