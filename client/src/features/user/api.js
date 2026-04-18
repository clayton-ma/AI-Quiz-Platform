import { API_BASE_URL, getAuthHeader } from "../../services/authHeader";
// Note: All functions rely on getAuthHeader from header.js which
// retrieves the JWT from localStorage.

/**
 * Fetches the profile data of the currently authenticated user.
 * @returns {Promise<Object>} The user profile object.
 * @throws {Error} If the request fails or the user is not found.
 */
export const fetchUser = async () => {
  // GET request to the user endpoint using shared auth headers
  const response = await fetch(`${API_BASE_URL}/user`, {
    headers: getAuthHeader(),
  });

  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch user");
  }

  const { data } = await response.json();
  return data;
};

/**
 * Updates the current user's profile information.
 * @param {Object} userData - The updated user fields (only firstname, lastname).
 * @returns {Promise<Object>} The updated user object.
 * @throws {Error} If the update fails.
 */
export const updateUser = async (userData) => {
  const response = await fetch(`${API_BASE_URL}/user`, {
    method: "PUT",
    headers: {
      ...getAuthHeader(), // Spread auth headers (Bearer token)
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });

  if (!response.ok) {
    // Attempt to extract specific errors message from server response
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to update user");
  }

  const { data } = await response.json();
  return data;
};

/**
 * Deletes the currently authenticated user's account.
 * @returns {Promise<void>}
 * @throws {Error} If the deletion fails.
 */
export const deleteUser = async () => {
  const response = await fetch(`${API_BASE_URL}/user`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });

  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to delete user");
  }
};
