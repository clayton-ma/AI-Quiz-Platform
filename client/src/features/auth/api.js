/**
 * @file auth.js
 * @description Service layer for handling user authentication including registration, login, and logout.
 */
import { API_BASE_URL } from "../../services/authHeader";

/**
 * Registers a new user with the provided information.
 * @param {Object} userInfo - The user registration data.
 * @param {string} userInfo.email - User's email address.
 * @param {string} userInfo.password - User's password.
 * @param {string} userInfo.firstname - User's first name.
 * @param {string} userInfo.lastname - User's last name.
 * @returns {Promise<void>} Resolves when registration is successful.
 * @throws {Error} If the registration request fails or server returns an error.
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
    const errors = await response.json();
    throw new Error(errors.errors || "Registration failed");
  }
};

/**
 * Authenticates a user and stores the JWT token in localStorage.
 * @param {Object} loginInfo - The user login credentials.
 * @param {string} loginInfo.email - User's email address.
 * @param {string} loginInfo.password - User's password.
 * @returns {Promise<void>} Resolves upon successful login and token storage.
 * @throws {Error} If authentication fails or server returns an error.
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
    const errors = await response.json();
    throw new Error(errors.errors || "Login failed");
  }

  // Assuming the response contains the JWT token
  const { token } = await response.json();

  // Store the token in localStorage
  localStorage.setItem("jwt", token);
};

/**
 * Logs the user out by removing the JWT token from local storage.
 * * @returns {void}
 */
export const logoutUser = () => {
  // Clear the token to invalidate the client-side session
  localStorage.removeItem("jwt");
};
