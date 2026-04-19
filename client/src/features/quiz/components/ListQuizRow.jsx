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
 * ListQuizRow renders a single quiz row inside the quiz table.
 */
export default function ListQuizRow(quiz) {
  const navigate = useNavigate();
  const [instantResult, setInstantResult] = useState(quiz.instant_result);

  if (!quiz) return null;

  const groupNames = quiz.groups?.map((g) => g.name).join(", ") || "No Group";

  const STATUS_CONFIG = {
    published: { color: "green", icon: <IconCircleCheck size={14} /> },
    draft: { color: "gray", icon: <IconClock size={14} /> },
    archived: { color: "red", icon: <IconAlertCircle size={14} /> },
  };

  const config = STATUS_CONFIG[quiz.status?.toLowerCase()] || {
    color: "blue",
    icon: null,
  };

  // ✅ TOGGLE LOGIC
  const handleToggleReleaseResults = async () => {
    try {
      const newValue = !instantResult;

      await toggleInstantResult(quiz._id, newValue);
      setInstantResult(newValue);
    } catch (err) {
      ShowErrorNotification(err);
    }
  };

  return (
    <Table.Tr>
      {/* Title */}
      <Table.Td>
        <Stack gap={0}>
          <Text fw={500}>{quiz.name}</Text>

          {quiz.description && (
            <Text size="xs" c="dimmed" truncate="end" style={{ maxWidth: 250 }}>
              {quiz.description}
            </Text>
          )}

          <Badge
            size="xs"
            variant="dot"
            color={instantResult ? "blue" : "gray"}
          >
            {instantResult ? "Results ON" : "Results OFF"}
          </Badge>
        </Stack>
      </Table.Td>

      {/* Status */}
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

      {/* Groups */}
      <Table.Td>
        <Tooltip label={groupNames} multiline w={220} withArrow>
          <Text size="sm" truncate="end" style={{ maxWidth: 150 }}>
            {groupNames}
          </Text>
        </Tooltip>
      </Table.Td>

      {/* Updated */}
      <Table.Td>
        <Text size="sm">
          {new Date(quiz.updatedAt).toLocaleString([], {
            dateStyle: "short",
            timeStyle: "short",
          })}
        </Text>
      </Table.Td>

      {/* Actions */}
      <Table.Td>
        <Group gap="xs" wrap="nowrap">
          {/* Attempt */}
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

          {/* Edit */}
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

          {/* ✅ TOGGLE BUTTON */}
          {quiz.isAdmin && quiz.status === "published" && (
            <ActionIcon
              variant="subtle"
              color={instantResult ? "red" : "green"}
              onClick={handleToggleReleaseResults}
              title={instantResult ? "Disable Results" : "Enable Results"}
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
