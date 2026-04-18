/**
 * @file authHeader.js
 * @description Utility for managing API base URL and authentication headers.
 */

/**
 * The base URL for all API requests, sourced from environment variables or defaulting to localhost.
 */
export const API_BASE_URL =
  import.meta.env.VITE_APIURL || "http://localhost:1989/api";

/**
 * Generates the Authorization header using the JWT stored in localStorage.
 * @returns {Object} An object containing the Authorization header.
 */
export const getAuthHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("jwt")}`,
});
