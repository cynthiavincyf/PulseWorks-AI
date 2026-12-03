import { Navigate, Outlet } from "react-router-dom";

// Works as a wrapper (<ProtectedRoute>...</ProtectedRoute>) and as a layout route
export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;
  return children ? children : <Outlet />;
}
