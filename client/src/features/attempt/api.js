import { API_BASE_URL, getAuthHeader } from "../../services/authHeader";

export const fetchAttemptsByQuizId = async (quizId, params = {}) => {
  const query = new URLSearchParams();
  if (params.page) query.append("page", params.page);
  if (params.limit) query.append("limit", params.limit);
  if (params.sort) query.append("sort", params.sort);

  const response = await fetch(
    `${API_BASE_URL}/attempt/quiz/${quizId}?${query.toString()}`,
    {
      headers: getAuthHeader(),
    },
  );
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch attempts");
  }
  const { data } = await response.json();
  const linkHeader = response.headers.get("Link") || "";
  return { data, linkHeader };
};

export const createAttempt = async (quizId) => {
  const response = await fetch(`${API_BASE_URL}/attempt/quiz/${quizId}`, {
    method: "POST",
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to create attempt");
  }
  const { data } = await response.json();
  return data;
};

export const fetchAttemptById = async (attemptId) => {
  const response = await fetch(`${API_BASE_URL}/attempt/${attemptId}`, {
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch attempt");
  }
  const { data } = await response.json();
  return data;
};

export const updateAttempt = async (attemptId, attemptData) => {
  const response = await fetch(`${API_BASE_URL}/attempt/${attemptId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
    body: JSON.stringify(attemptData),
  });

  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to update attempt");
  }
  const { data } = await response.json();
  return data;
};

export const deleteAttempt = async (attemptId) => {
  const response = await fetch(`${API_BASE_URL}/attempt/${attemptId}`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to delete attempt");
  }
};
