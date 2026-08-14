import { Navigate } from "react-router-dom"

// Minimal ProtectedRoute placeholder. Replace auth check as needed.
export default function ProtectedRoute({ children }) {
  const isAuthenticated = true // TODO: wire real auth

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}
