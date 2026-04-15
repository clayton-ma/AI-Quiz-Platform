/**
 * @file auth.js
 * @description Service layer for handling user authentication including registration, login, and logout.
 */
import { API_BASE_URL } from "../../services/authHeader";

/**
 * Registers a new user with the provided information.
 * @param {Object} userInfo - The user registration data (email, password, firstname, lastname, role).
 * @returns {Promise<void>}
 * @throws {Error} If the registration request fails.
 */
export const registerUser = async (userInfo) => {
  // Send POST request to the registration endpoint
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userInfo),
  });

  // Handle server-side validation or connection errors
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.errors || "Registration failed");
  }
};

/**
 * Authenticates a user and stores the JWT token in localStorage.
 * @param {Object} loginInfo - The user login credentials.
 * @returns {Promise<void>}
 * @throws {Error} If authentication fails.
 */
export const loginUser = async (loginInfo) => {
  // Send credentials to the login endpoint
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(loginInfo),
  });

  // Check if the response status is in the 200-299 range
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.errors || "Login failed");
  }

  // Assuming the response contains the JWT token
  const { token } = await response.json();

  // Store the token in localStorage
  localStorage.setItem("jwt", token);
};

/**
 * Logs the user out by removing the JWT token from local storage.
 */
export const logoutUser = () => {
  // Clear the token to invalidate the client-side session
  localStorage.removeItem("jwt");
};
