import {
  Paper,
  Title,
  Text,
  Stack,
  Divider,
  Group,
  Badge,
} from "@mantine/core";
import { IconInfoCircle, IconCheck, IconLock } from "@tabler/icons-react";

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
      <Stack gap="md">
        <Group justify="space-between" align="center">
          <Stack gap={4}>
            {/* Quiz Title */}
            <Title order={2} c="blue.7">
              {quiz.name || "Untitled Quiz"}
            </Title>
          </Stack>

          <Badge
            variant="light"
            color={quiz.instant_result ? "green" : "orange"}
            size="lg"
            leftSection={
              quiz.instant_result ? (
                <IconCheck size={14} />
              ) : (
                <IconLock size={14} />
              )
            }
          >
            {quiz.instant_result
              ? "Results Released Instantly"
              : "Results Hidden"}
          </Badge>
        </Group>

        <Divider variant="dashed" />

        {/* Quiz Description Section */}
        <Text
          c="dimmed"
          size="sm"
          style={{ display: "flex", alignItems: "center", gap: "8px" }}
        >
          <IconInfoCircle size={16} />
          <Text span inherit fw={500} c="dark">
            {quiz.description || "No description provided for this quiz."}
          </Text>
        </Text>
      </Stack>
    </Paper>
  );
}
