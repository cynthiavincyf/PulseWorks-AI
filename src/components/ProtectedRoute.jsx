import { Navigate, Outlet } from "react-router-dom";
import { getCurrentUser } from "@/lib/auth";

// Works as a wrapper (<ProtectedRoute>...</ProtectedRoute>) and as a layout route
export default function ProtectedRoute({ children, requiredRole }) {
  const user = getCurrentUser();
  if (!user) return <Navigate to="/login" replace />;

  if (requiredRole) {
    const allowed = Array.isArray(requiredRole)
      ? requiredRole.includes(user.role)
      : user.role === requiredRole;
    if (!allowed) return <Navigate to="/tasks" replace />;
  }

  return children ? children : <Outlet />;
}
