import { Navigate, Outlet, useLocation } from "react-router-dom";
import showNotification from "../components/ui/showNotification";
import { useAuth } from "./providers/AuthContext";
import { Loader, Center } from "@mantine/core";

/**
 * ProtectedRoute component restricts access to authenticated users only.
 * It checks the authentication state from AuthContext and either:
 * 1. Shows a loading spinner while checking auth status.
 * 2. Redirects to login with a notification if the user is not authenticated.
 * 3. Renders the child routes (via Outlet) if the user is logged in.
 *
 * @returns {JSX.Element} The protected content, a redirect, or a loading state.
 */
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Prevent flickering or premature redirects while the initial auth check is in progress
  if (loading) {
    return (
      <Center h="100vh">
        <Loader />
      </Center>
    );
  }

  const isLoggedIn = user !== null;

  // If the user is not logged in, redirect to the login page.
  // We store the current 'location' in the navigation state so we can
  // redirect the user back to their intended destination after successful login.
  if (!isLoggedIn) {
    // Trigger a global notification to inform the user why they were redirected
    showNotification({
      id: "auth-required",
      title: "Authentication Required",
      message: "Please login before accessing this page",
      type: "error",
    });

    return <Navigate replace to="/auth/login" state={{ from: location }} />;
  }

  // User is authenticated, render the nested route components
  return <Outlet />;
}
