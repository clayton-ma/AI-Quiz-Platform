import { useNavigate } from "react-router-dom";
import { useState } from "react";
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
  IconSend,
  IconSendOff,
} from "@tabler/icons-react";

import ShowErrorNotification from "@/components/ui/ShowErrorNotification";
import { toggleInstantResult } from "../api";

/**
 * ListQuizRow component renders a single row within the ListQuizTable.
 * It displays quiz metadata and provides context-aware actions based on quiz status and user permissions.
 *
 * @param {Object} quiz - The quiz data object including status, groups, and permissions.
 */
export default function ListQuizRow(quiz) {
  const navigate = useNavigate();
  // Local state for instant_result to provide immediate UI feedback when toggled
  const [instantResult, setInstantResult] = useState(quiz.instant_result);

  if (!quiz) return null;

  const groupNames = quiz.groups?.map((g) => g.name).join(", ") || "No Group";

  // Configuration for status badges to ensure visual consistency
  const STATUS_CONFIG = {
    published: { color: "green", icon: <IconCircleCheck size={14} /> },
    draft: { color: "gray", icon: <IconClock size={14} /> },
    archived: { color: "red", icon: <IconAlertCircle size={14} /> },
  };

  const config = STATUS_CONFIG[quiz.status?.toLowerCase()] || {
    color: "blue",
    icon: null,
  };

  /**
   * Toggles the instant_result setting for a published quiz.
   * This allows instructors to hide or reveal scores after a quiz is live.
   */
  const handleToggleReleaseResults = async () => {
    try {
      const newValue = !instantResult;
      await toggleInstantResult(quiz._id, newValue); // API call
      setInstantResult(newValue);
    } catch (err) {
      ShowErrorNotification(err);
    }
  };

  return (
    <Table.Tr>
      {/* Quiz Title and Description */}
      <Table.Td>
        <Stack gap={0}>
          <Text fw={500}>{quiz.name}</Text>

          {/* Truncated description for layout consistency */}
          {quiz.description && (
            <Text size="xs" c="dimmed" truncate="end" style={{ maxWidth: 250 }}>
              {quiz.description}
            </Text>
          )}

          {/* Indicator for result release status */}
          <Badge
            size="xs"
            variant="dot"
            color={instantResult ? "blue" : "gray"}
          >
            {instantResult ? "Results ON" : "Results OFF"}
          </Badge>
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

      {/* Assigned Groups with Tooltip for overflow */}
      <Table.Td>
        <Tooltip label={groupNames} multiline w={220} withArrow>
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

      {/* Contextual Action Buttons */}
      <Table.Td>
        <Group gap="xs" wrap="nowrap">
          {/* View/Attempt: Available for all users on published quizzes */}
          {quiz.status === "published" && (
            <ActionIcon
              variant="subtle"
              color="blue"
              onClick={() => navigate(`/attempt/quiz/${quiz._id}`)}
              title="Attempt Quiz"
              aria-label="Attempt Quiz"
            >
              <IconEye size={18} />
            </ActionIcon>
          )}

          {/* Edit: Only for admins and only if quiz is still in draft */}
          {quiz.isAdmin && quiz.status === "draft" && (
            <ActionIcon
              variant="subtle"
              color="orange"
              onClick={() => navigate(`/quiz/edit-quiz/${quiz._id}`)}
              title="Edit Quiz"
              aria-label="Edit Quiz"
            >
              <IconEdit size={18} />
            </ActionIcon>
          )}

          {/* Toggle Results: Admin-only control for published quizzes */}
          {quiz.isAdmin && quiz.status === "published" && (
            <ActionIcon
              variant="subtle"
              color={instantResult ? "red" : "green"}
              onClick={handleToggleReleaseResults}
              title={instantResult ? "Disable Results" : "Enable Results"}
              aria-label={instantResult ? "Disable Results" : "Enable Results"}
            >
              {instantResult ? (
                <IconSendOff size={18} />
              ) : (
                <IconSend size={18} />
              )}
            </ActionIcon>
          )}
        </Group>
      </Table.Td>
    </Table.Tr>
  );
}
