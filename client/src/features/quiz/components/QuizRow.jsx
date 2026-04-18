import { useNavigate } from "react-router-dom";
import {
  Table,
  Text,
  Group,
  ActionIcon,
  Tooltip,
  Badge,
  Stack,
} from "@mantine/core";
import {
  IconEdit,
  IconEye,
  IconCircleCheck,
  IconClock,
  IconAlertCircle,
} from "@tabler/icons-react";

/**
 * QuizRow component renders a single row within the QuizTable.
 * It displays quiz metadata and provides navigation actions based on user permissions.
 *
 * @param {Object} quiz - The quiz data object
 * @param {string} quiz._id - Unique identifier for the quiz
 * @param {string} quiz.name - Display name of the quiz
 * @param {string} quiz.groupName - Name of the group the quiz belongs to
 * @param {string} quiz.updatedAt - ISO timestamp of the last update
 * @param {boolean} quiz.isAdmin - Whether the current user has admin rights for this quiz
 */
export default function QuizRow(quiz) {
  const navigate = useNavigate();

  // Join multiple group names into a comma-separated string
  const groupNames = quiz.groups?.map((g) => g.name).join(", ") || "No Group";

  // Configuration for status badges to ensure visual consistency across the UI
  const STATUS_CONFIG = {
    published: { color: "green", icon: <IconCircleCheck size={14} /> },
    draft: { color: "gray", icon: <IconClock size={14} /> },
    archived: { color: "red", icon: <IconAlertCircle size={14} /> },
  };

  const config = STATUS_CONFIG[quiz.status?.toLowerCase()] || {
    color: "blue",
    icon: null,
  };

  return (
    <Table.Tr key={quiz._id}>
      {/* Quiz Title and Description */}
      <Table.Td>
        <Stack gap={0}>
          <Text fw={500}>{quiz.name}</Text>
          {quiz.description && (
            <Text size="xs" c="dimmed" truncate="end" style={{ maxWidth: 250 }}>
              {quiz.description}
            </Text>
          )}
        </Stack>
      </Table.Td>

      {/* Quiz Status Badge */}
      <Table.Td>
        <Badge
          color={config.color}
          variant="light"
          leftSection={config.icon}
          style={{ textTransform: "capitalize" }}
        >
          {quiz.status || "Unknown"}
        </Badge>
      </Table.Td>

      {/* Group Name with Tooltip for long names */}
      <Table.Td>
        <Tooltip
          label={groupNames}
          multiline
          w={220}
          withArrow
          transitionProps={{ transition: "fade", duration: 200 }}
        >
          <Text size="sm" truncate="end" style={{ maxWidth: 150 }}>
            {groupNames}
          </Text>
        </Tooltip>
      </Table.Td>

      {/* Formatted Last Updated Date */}
      <Table.Td>
        <Text size="sm">
          {new Date(quiz.updatedAt).toLocaleString([], {
            dateStyle: "short",
            timeStyle: "short",
          })}
        </Text>
      </Table.Td>

      {/* Action Buttons */}
      <Table.Td>
        <Group gap="xs" wrap="nowrap">
          {/* Attempt Quiz: Available if published */}
          {quiz.status === "published" && (
            <ActionIcon
              variant="subtle"
              color="blue"
              onClick={() => navigate(`/attempt/quiz/${quiz._id}`)}
              title="Attempt Quiz"
            >
              <IconEye size={18} />
            </ActionIcon>
          )}

          {/* Edit Quiz: Only visible if admin and in draft status */}
          {quiz.isAdmin && quiz.status === "draft" && (
            <ActionIcon
              variant="subtle"
              color="orange"
              onClick={() => navigate(`/quiz/edit-quiz/${quiz._id}`)}
              title="Edit Quiz"
            >
              <IconEdit size={18} />
            </ActionIcon>
          )}
        </Group>
      </Table.Td>
    </Table.Tr>
  );
}
