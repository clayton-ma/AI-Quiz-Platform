import { API_BASE_URL, getAuthHeader } from "../../services/authHeader";

export const fetchQuizzes = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.page) query.append("page", params.page);
  if (params.limit) query.append("limit", params.limit);
  if (params.search) query.append("search", params.search);
  if (params.sort) query.append("sort", params.sort);

  const response = await fetch(`${API_BASE_URL}/quiz?${query.toString()}`, {
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch quizzes");
  }
  const quizzes = await response.json();
  const linkHeader = response.headers.get("Link") || "";
  return { quizzes, linkHeader };
};

export const fetchQuizById = async (quizId) => {
  const response = await fetch(`${API_BASE_URL}/quiz/${quizId}`, {
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch quiz");
  }
  return await response.json();
};

export const fetchQuizMetadata = async (quizId) => {
  const response = await fetch(`${API_BASE_URL}/quiz/metadata/${quizId}`, {
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch quiz");
  }
  return await response.json();
};

export const fetchQuizByIdForEdit = async (quizId) => {
  const response = await fetch(`${API_BASE_URL}/quiz/${quizId}/edit`, {
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch quiz");
  }
  return await response.json();
};

export const createQuiz = async (quizData) => {
  if (!quizData.name || !quizData.groupIds) {
    throw new Error("Quiz name and Group ID are required");
  }

  const response = await fetch(`${API_BASE_URL}/quiz`, {
    method: "POST",
    headers: {
      ...getAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(quizData),
  });

  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.error || "Failed to create quiz");
  }
  return await response.json();
};

export const updateQuiz = async (quizId, quizData) => {
  const response = await fetch(`${API_BASE_URL}/quiz/${quizId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
    body: JSON.stringify(quizData),
  });

  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to update quiz");
  }
  return await response.json();
};

export const deleteQuiz = async (quizId) => {
  const response = await fetch(`${API_BASE_URL}/quiz/${quizId}`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to delete quiz");
  }
};

export const generateQuestions = async (topic, numQuestions) => {
  const response = await fetch(`${API_BASE_URL}/ai`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader(),
    },
    body: JSON.stringify({ topic, question_count: numQuestions }),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.error || "Failed to generate questions");
  }
  return await response.json();
};
