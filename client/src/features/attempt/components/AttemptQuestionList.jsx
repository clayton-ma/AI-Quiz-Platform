import { Stack } from "@mantine/core";
import AttemptQuestion from "./AttemptQuestion";

/**
 * AttemptQuestionList component renders a list of questions for a quiz attempt.
 *
 * @param {Array} questions - Array of question objects
 * @param {Object} answers - Map of questionId to selectedOptionId
 * @param {Function} onAnswerChange - Callback when an answer is selected
 * @param {boolean} disabled - Whether the inputs should be disabled
 */
export default function AttemptQuestionList({
  questions,
  answers,
  onAnswerChange,
  disabled,
}) {
  if (!questions || questions.length === 0) return null;

  return (
    <Stack gap="lg">
      {questions.map((question, index) => (
        <AttemptQuestion
          key={question._id}
          question={question}
          index={index}
          selectedOptionId={answers[question._id]}
          onSelect={(val) => onAnswerChange(question._id, val)}
          disabled={disabled}
        />
      ))}
    </Stack>
  );
}
