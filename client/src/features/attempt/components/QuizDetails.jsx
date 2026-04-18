import { Paper, Title, Text, Stack, Divider } from "@mantine/core";

/**
 * QuizDetails component displays the static metadata of a quiz.
 * This is typically used as a header in the attempt listing or preview pages.
 *
 * @param {Object} props.quiz - The quiz object containing name and description.
 */
export default function QuizDetails({ quiz }) {
  // Prevent rendering if quiz data hasn't loaded yet
  if (!quiz) return null;

  return (
    <Paper withBorder p="xl" radius="md" shadow="sm">
      <Stack gap="xs">
        {/* Quiz Title */}
        <Title order={2} c="blue.7">
          {quiz.name || "Untitled Quiz"}
        </Title>

        <Divider />

        {/* Quiz Description Section */}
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
