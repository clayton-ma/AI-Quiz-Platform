import { useNavigate } from "react-router-dom";
import { Table, Text, Group, ActionIcon, Tooltip, Badge } from "@mantine/core";
import { Edit, Eye, CircleCheck, Clock, AlertCircle } from "tabler-icons-react";

/**
 * QuizRow component renders a single row within the QuizTable.
 * It displays quiz metadata and provides navigation actions based on user permissions.
 *
 * @param {Object} quiz - The quiz data object
 * @param {string} quiz._id - Unique identifier for the quiz
 * @param {string} quiz.name - Display name of the quiz
 * @param {string} quiz.groupName - Name of the group the quiz belongs to
 * @param {string} quiz.updated_at - ISO timestamp of the last update
 * @param {string} quiz.role - The current user's role in the context of this quiz ('admin' or 'member')
 */
export default function QuizRow(quiz) {
  const navigate = useNavigate();

  // Configuration for status badges to ensure visual consistency across the UI
  const statusConfig = {
    published: { color: "green", icon: <CircleCheck size={14} /> },
    draft: { color: "gray", icon: <Clock size={14} /> },
    archived: { color: "red", icon: <AlertCircle size={14} /> },
  };
  // Fallback to blue if status is undefined or doesn't match known keys
  const config = statusConfig[quiz.status?.toLowerCase()] || {
    color: "blue",
    icon: null,
  };

  return (
    <Table.Tr key={quiz._id}>
      {/* Quiz Title */}
      <Table.Td>
        <Text fw={500}>{quiz.name}</Text>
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
          label={quiz.groupName}
          withArrow
          position="top-start"
          disabled={quiz.groupName.length <= 20}
        >
          <Text
            size="sm"
            style={{
              maxWidth: 150,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {quiz.groupName}
          </Text>
        </Tooltip>
      </Table.Td>

      {/* Formatted Last Updated Date */}
      <Table.Td>{new Date(quiz.updated_at).toLocaleString()}</Table.Td>

      {/* Action Buttons */}
      <Table.Td>
        <Group gap="xs">
          {/* View Quiz: Available to all users */}
          <ActionIcon
            variant="subtle"
            color="blue"
            onClick={() => navigate(`/quiz/view-quiz/${quiz._id}`)}
            title="View Quiz"
          >
            <Eye size={18} />
          </ActionIcon>

          {/* Edit Quiz: Only visible if the user has admin privileges for this quiz/group */}
          {quiz.role === "admin" && (
            <ActionIcon
              variant="subtle"
              color="orange"
              onClick={() => navigate(`/quiz/edit-quiz/${quiz._id}`)}
              title="Edit Quiz"
            >
              <Edit size={18} />
            </ActionIcon>
          )}
        </Group>
      </Table.Td>
    </Table.Tr>
  );
}
