import { useNavigate } from "react-router-dom";
import { Table, Text, Group, ActionIcon, Badge } from "@mantine/core";
import { Eye, CircleCheck, Clock, PlayerPlay } from "tabler-icons-react";

/**
 * AttemptRow component renders a single row within the AttemptTable.
 * It displays attempt metadata and provides navigation actions.
 *
 * @param {Object} attempt - The attempt data object
 */
export default function AttemptRow(attempt) {
  const navigate = useNavigate();

  // Configuration for status badges to ensure visual consistency across the UI
  const statusConfig = {
    submitted: { color: "green", icon: <CircleCheck size={14} /> },
    saved: { color: "blue", icon: <Clock size={14} /> },
    completed: { color: "green", icon: <CircleCheck size={14} /> },
    in_progress: { color: "blue", icon: <Clock size={14} /> },
  };

  // Fallback to blue if status is undefined or doesn't match known keys
  const config = statusConfig[attempt.status?.toLowerCase()] || {
    color: "blue",
    icon: null,
  };

  return (
    <Table.Tr key={attempt._id}>
      {/* Attempt Status Badge */}
      <Table.Td>
        <Badge
          color={config.color}
          variant="light"
          leftSection={config.icon}
          style={{ textTransform: "none" }}
        >
          {attempt.status?.replace("_", " ").toUpperCase() || "Unknown"}
        </Badge>
      </Table.Td>

      {/* Formatted Last Updated Date */}
      <Table.Td>{new Date(attempt.updatedAt).toLocaleString()}</Table.Td>

      {/* Score */}
      <Table.Td>
        {attempt.score != null ? `${attempt.score}%` : "Not Released"}
      </Table.Td>
      {/* Action Buttons */}
      <Table.Td>
        <Group gap="xs">
          {attempt.status === "saved" ? (
            <ActionIcon
              variant="subtle"
              color="green"
              onClick={() =>
                navigate(`/attempt/take/${attempt.quiz_id}/${attempt._id}`)
              }
              title="Continue Attempt"
            >
              <PlayerPlay size={18} />
            </ActionIcon>
          ) : (
            <ActionIcon
              variant="subtle"
              color="blue"
              onClick={() => navigate(`/attempt/view-attempt/${attempt._id}`)}
              title="View Results"
            >
              <Eye size={18} />
            </ActionIcon>
          )}
        </Group>
      </Table.Td>
    </Table.Tr>
  );
}
