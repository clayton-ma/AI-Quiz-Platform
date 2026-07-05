import React from "react";
import { Card, Stack, Text, Group, Badge, Paper } from "@mantine/core";
import { IconCheck, IconX } from "@tabler/icons-react";

/**
 * ViewQuestion component displays a question with the user's answer and the correct answer.
 *
 * @param {Object} question - The question object
 * @param {number} index - Question index
 * @param {string} selectedOptionId - The ID of the option selected by the user
 */
export default function ViewQuestion({ question, index, selectedOptionId }) {
  // Prevent rendering if question data is missing
  if (!question) return null;

  return (
    <Card withBorder shadow="sm" radius="md" p="lg">
      <Stack gap="md">
        {/* Question Header with Status Badge */}
        <Group justify="space-between">
          <Text fw={700} size="lg">
            Question {index + 1}
          </Text>
          {selectedOptionId && (
            <Badge
              color={
                question.options.find((o) => o._id === selectedOptionId)
                  ?.is_correct
                  ? "green"
                  : "red"
              }
              variant="light"
            >
              {question.options.find((o) => o._id === selectedOptionId)
                ?.is_correct
                ? "Correct"
                : "Incorrect"}
            </Badge>
          )}
        </Group>

        <Text size="md">{question.content}</Text>

        <Stack gap="xs">
          {question.options?.map((option) => {
            const isSelected = option._id === selectedOptionId;
            const isCorrect = option.is_correct;
            const borderColor = isCorrect
              ? "green"
              : isSelected
                ? "red"
                : "gray.3";
            const bgColor = isCorrect
              ? "green.0"
              : isSelected
                ? "red.0"
                : "transparent";

            return (
              <Paper
                key={option._id}
                withBorder
                p="sm"
                radius="sm"
                style={{ borderColor, backgroundColor: bgColor }}
              >
                <Group justify="space-between">
                  <Text size="sm" fw={isSelected || isCorrect ? 600 : 400}>
                    {option.content}
                  </Text>
                  <Group gap="xs">
                    {isSelected && (
                      <Badge
                        size="xs"
                        variant="filled"
                        color={isCorrect ? "green" : "red"}
                      >
                        Your Answer
                      </Badge>
                    )}
                    {isCorrect && <IconCheck size={16} color="green" />}
                  </Group>
                </Group>
              </Paper>
            );
          })}
        </Stack>
      </Stack>
    </Card>
  );
}
