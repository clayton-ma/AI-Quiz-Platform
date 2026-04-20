import { createContext, useContext, useState, useEffect } from "react";
import ShowErrorNotification from "@/components/ui/ShowErrorNotification";
import { fetchUser } from "../../features/user/api";

const AuthContext = createContext();

/**
 * AuthProvider component that wraps the application and provides authentication state.
 * It manages the current user object, loading status, and authentication methods.
 *
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Child components to be wrapped by the provider
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On initial mount, check if a JWT exists and attempt to fetch user details
  useEffect(() => {
    const initAuth = async () => {
      try {
        // Check localStorage for existing token to restore session
        if (localStorage.getItem("jwt")) {
          const loginedUser = await fetchUser();
          if (loginedUser) setUser(loginedUser);
        }
      } catch (errors) {
        localStorage.removeItem("jwt");
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, []);

  /**
   * Refreshes the user state from the server.
   * Called after a successful login API call has stored the JWT.
   */
  const refreshUser = async () => {
    setLoading(true);
    try {
      if (localStorage.getItem("jwt")) {
        const freshUser = await fetchUser();
        if (freshUser) setUser(freshUser);
      }
    } catch (errors) {
      ShowErrorNotification(errors);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Clears the authentication state and removes the JWT from local storage.
   */
  const clearUser = () => {
    localStorage.removeItem("jwt");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, refreshUser, clearUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Custom hook to access the AuthContext.
 * Provides { user, refreshUser, clearAuth, loading }.
 *
 * @returns {Object} Authentication context value
 */
export const useAuth = () => useContext(AuthContext);
