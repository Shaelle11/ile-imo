import { Navigate, useLocation } from "react-router-dom"
import { useSession } from "../hooks/useSession"

export default function ProtectedRoute({ children }) {
  const { session, loading } = useSession()
  const location = useLocation()

  if (loading) return <div className="h-screen bg-paper" aria-busy="true" />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  return children
}
