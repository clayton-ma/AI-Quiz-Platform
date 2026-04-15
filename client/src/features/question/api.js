import { API_BASE_URL, getAuthHeader } from "../../services/authHeader";

/**
 * Fetches all questions for a specific quiz.
 * @async
 * @param {string} quizId - The ID of the quiz.
 * @returns {Promise<Array>} List of questions with their options.
 */
export const fetchQuestions = async (quizId) => {
  if (!quizId) throw new Error("Quiz ID is required");

  const url = new URL(`${API_BASE_URL}/question`);
  url.searchParams.append("quizId", quizId);

  const response = await fetch(`${API_BASE_URL}/`, {
    headers: getAuthHeader(),
  });

  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch questions");
  }
  return await response.json();
};

/**
 * Fetches a single question by its ID.
 * @async
 * @param {string} questionId - The ID of the question.
 * @returns {Promise<Object>} The question object including options.
 */
export const fetchQuestionById = async (questionId) => {
  const response = await fetch(`${API_BASE_URL}/question/${questionId}`, {
    headers: getAuthHeader(),
  });

  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch question");
  }
  return await response.json();
};

/**
 * Note: Options are typically returned as part of the question object
 * via the 'populate("options")' call in the backend controller.
 * To add a new option, use the POST /api/question/:id/options endpoint.
 */
