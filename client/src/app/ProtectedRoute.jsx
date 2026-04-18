import { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import ShowNotification from "../components/ui/ShowNotification";
import { useAuth } from "./providers/AuthContext";
import LoadingState from "../components/ui/LoadingState";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  const isLoggedIn = user !== null;

  useEffect(() => {
    if (!loading && !isLoggedIn) {
      ShowNotification({
        id: "auth-required",
        title: "Authentication Required",
        message: "Please login before accessing this page",
        type: "error",
      });
    }
  }, [loading, isLoggedIn]);

  if (loading) {
    return <LoadingState />;
  }

  if (!isLoggedIn) {
    return <Navigate replace to="/auth/login" />;
  }

  return <Outlet />;
}
