import React, { useEffect, useState, useCallback } from "react";
import {
  Card,
  Group,
  Title,
  ActionIcon,
  Stack,
  TextInput,
} from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import EditOptionCard from "./EditOptionCard";

function EditQuestionCard1({
  question,
  index,
  removeQuestion,
  updateQuestion,
}) {
  const questionId = question.id || question._id;

  // ✅ Local state (prevents re-render on every keystroke upstream)
  const [content, setContent] = useState(question.content || "");

  // keep in sync if parent changes externally
  useEffect(() => {
    setContent(question.content || "");
  }, [question.content]);

  // ✅ commit only on blur (not every keystroke)
  const commitContent = useCallback(() => {
    updateQuestion(questionId, "content", content);
  }, [updateQuestion, questionId, content]);

  const handleRemove = useCallback(() => {
    removeQuestion(questionId);
  }, [removeQuestion, questionId]);

  const handleOptionChange = useCallback(
    (optIndex, change) => {
      const newOptions = [...question.options];
      newOptions[optIndex] = change;

      updateQuestion(questionId, "options", newOptions);
    },
    [question.options, updateQuestion, questionId],
  );

  return (
    <Card withBorder shadow="sm">
      <Group justify="space-between" mb="xs">
        <Title order={5}>Question {index + 1}</Title>

        <ActionIcon color="red" variant="light" onClick={handleRemove}>
          <IconTrash size={16} />
        </ActionIcon>
      </Group>

      <Stack gap="sm">
        {/* ✅ Local state input */}
        <TextInput
          placeholder="Enter the question text"
          label="Question"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onBlur={commitContent}
        />

        <Stack gap="xs" mt="xs">
          {question.options.map((option, optIndex) => (
            <EditOptionCard
              key={option.id || optIndex} // ⚠️ replace optIndex with stable id if possible
              optIndex={optIndex}
              option={option}
              handleOptionChange={handleOptionChange}
            />
          ))}
        </Stack>
      </Stack>
    </Card>
  );
}

// ✅ prevents unnecessary rerenders
export default React.memo(EditQuestionCard);
