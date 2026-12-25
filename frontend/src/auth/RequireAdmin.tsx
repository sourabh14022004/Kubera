import { Navigate } from "react-router";
import { useAuth } from "../context/auth-context";

interface RequireAdminProps {
  children: React.ReactNode;
}

function RequireAdmin({ children }: RequireAdminProps) {
  const { canAccessAdminDashboard } = useAuth();

  if (!canAccessAdminDashboard) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export default RequireAdmin;