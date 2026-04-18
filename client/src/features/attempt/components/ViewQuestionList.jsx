import { Stack } from "@mantine/core";
import ViewQuestion from "./ViewQuestion";

/**
 * ViewQuestionList component renders a list of questions with their results.
 *
 * @param {Array} questions - Array of question objects
 * @param {Object} answers - Map of questionId to selectedOptionId
 */
export default function ViewQuestionList({ questions, selectedAnswers }) {
  if (!questions || questions.length === 0) return null;

  // Convert answers array to map if it's not already
  const answersMap = Array.isArray(selectedAnswers)
    ? selectedAnswers.reduce(
        (acc, curr) => ({
          ...acc,
          [curr.question_id]: curr.selected_option_id,
        }),
        {},
      )
    : selectedAnswers || {};
  return (
    <Stack gap="lg">
      {/* Map through questions to display the result for each */}
      {questions.map((question, index) => (
        <ViewQuestion
          key={question._id}
          question={question}
          index={index}
          selectedOptionId={answersMap[question._id]}
        />
      ))}
    </Stack>
  );
}
