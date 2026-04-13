const API_BASE_URL = process.env.APIURL || "http://localhost:1989/api";

export const fetchQuizzes = async () => {
  const token = localStorage.getItem("jwt");
  const response = await fetch(`${API_BASE_URL}/quizzes`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error("Failed to fetch quizzes");
  return await response.json();
};

export const fetchQuizById = async (quizId) => {
  const token = localStorage.getItem("jwt");
  const response = await fetch(`${API_BASE_URL}/quizzes/${quizId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error("Failed to fetch quiz");
  return await response.json();
};

export const createQuiz = async (quizData) => {
  const token = localStorage.getItem("jwt");
  const response = await fetch(`${API_BASE_URL}/quizzes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(quizData),
  });

  if (!response.ok) throw new Error("Failed to create quiz");
  return await response.json();
};

export const updateQuiz = async (quizId, quizData) => {
  const token = localStorage.getItem("jwt");
  const response = await fetch(`${API_BASE_URL}/quizzes/${quizId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(quizData),
  });

  if (!response.ok) throw new Error("Failed to update quiz");
  return await response.json();
};

export const deleteQuiz = async (quizId) => {
  const token = localStorage.getItem("jwt");
  const response = await fetch(`${API_BASE_URL}/quizzes/${quizId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error("Failed to delete quiz");
};
