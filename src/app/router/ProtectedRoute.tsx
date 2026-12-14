import { Navigate, Outlet, useLocation } from "react-router-dom";
import AuthLoadingScreen from "@/features/auth/components/AuthLoadingScreen";
import { useAuth } from "@/features/auth/hooks/use-auth";

export default function ProtectedRoute() {
  const { isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
