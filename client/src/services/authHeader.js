export const API_BASE_URL =
  import.meta.env.VITE_APIURL || "http://localhost:1989/api";

export const getAuthHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("jwt")}`,
});
