import { Paper, Title, Text, Stack, Divider } from "@mantine/core";

/**
 * QuizDetails component displays the basic information of a quiz.
 *
 * @param {Object} quiz - The quiz object containing name and description.
 */
export default function QuizDetails({ quiz }) {
  if (!quiz) return null;

  return (
    <Paper withBorder p="xl" radius="md" shadow="sm">
      <Stack gap="xs">
        <Title order={2} c="blue.7">
          {quiz.name || "Untitled Quiz"}
        </Title>
        <Divider />
        <Text size="lg" fw={500} mt="sm">
          Description
        </Text>
        <Text c="dimmed">
          {quiz.description || "No description provided for this quiz."}
        </Text>
      </Stack>
    </Paper>
  );
}
