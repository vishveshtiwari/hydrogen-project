//if user tries to go to dashboard they would be redirected to login page

import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";


const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user,loading } = useAuth();

  if (loading) return null;
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
