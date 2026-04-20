import {
  Paper,
  Title,
  Text,
  Group,
  Button,
  Stack,
  Badge,
  Divider,
} from "@mantine/core";
import { IconDeviceFloppy, IconSend } from "@tabler/icons-react";

/**
 * AttemptDetails component displays the header information for a quiz attempt
 * and provides actions to save or submit.
 *
 * @param {Object} quiz - The quiz metadata
 * @param {Object} attempt - The current attempt data
 * @param {Function} onSave - Handler for saving progress
 * @param {Function} onSubmit - Handler for final submission
 * @param {boolean} loading - Loading state for buttons
 */
export default function AttemptDetails({
  quiz,
  attempt,
  onSave,
  onSubmit,
  loading,
}) {
  // Return null if essential data is missing to prevent rendering errors
  if (!quiz || !attempt) return null;

  return (
    <Paper withBorder p="lg" radius="md" shadow="sm" mb="md">
      {/* Header Section: Quiz Title and Start Time */}
      <Stack gap="xs">
        <Group justify="space-between" align="flex-start">
          <Stack gap={2}>
            <Title order={2}>{quiz.name || "Quiz Attempt"}</Title>
            <Text size="sm" c="dimmed">
              Started on: {new Date(attempt.createdAt).toLocaleString()}
            </Text>
          </Stack>
          {/* Visual indicator that the attempt is currently active */}
          <Badge size="lg" variant="dot" color="blue">
            In Progress
          </Badge>
        </Group>

        <Divider my="sm" />

        {/* Action Buttons: Save for later or Submit for grading */}
        <Group justify="flex-end">
          <Button
            variant="light"
            leftSection={<IconDeviceFloppy size={18} />}
            onClick={onSave}
            loading={loading}
          >
            Save Progress
          </Button>
          <Button
            color="green"
            leftSection={<IconSend size={18} />}
            onClick={onSubmit}
            loading={loading}
          >
            Submit Attempt
          </Button>
        </Group>
      </Stack>
    </Paper>
  );
}
