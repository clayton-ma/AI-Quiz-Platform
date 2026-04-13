import { useNavigate } from "react-router-dom";
import { Table, Text, Badge, Group, ActionIcon } from "@mantine/core";
import { Eye, Edit } from "tabler-icons-react";

export default function QuizTable({ filteredQuizzes }) {
  const navigate = useNavigate();
  // Mock user role - in real app, get from Auth context
  const userRole = "admin";

  const rows = filteredQuizzes.map((quiz) => (
    <Table.Tr key={quiz.id}>
      <Table.Td>
        <Text fw={500}>{quiz.name}</Text>
      </Table.Td>
      <Table.Td>
        <Badge color={quiz.score === "N/A" ? "gray" : "blue"} variant="light">
          {quiz.score}
        </Badge>
      </Table.Td>
      <Table.Td>{quiz.group}</Table.Td>
      <Table.Td>{quiz.lastUpdate}</Table.Td>
      <Table.Td>
        <Group gap="xs">
          <ActionIcon
            variant="subtle"
            color="blue"
            onClick={() => navigate("/quiz/view-quiz")}
            title="View Quiz"
          >
            <Eye size={18} />
          </ActionIcon>

          {userRole === "admin" && (
            <ActionIcon
              variant="subtle"
              color="orange"
              onClick={() => navigate("/quiz/edit-quiz")}
              title="Edit Quiz"
            >
              <Edit size={18} />
            </ActionIcon>
          )}
        </Group>
      </Table.Td>
    </Table.Tr>
  ));

  return (
    <Table verticalSpacing="sm" highlightOnHover minWidth={600}>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Quiz Name</Table.Th>
          <Table.Th>Your Score</Table.Th>
          <Table.Th>Group</Table.Th>
          <Table.Th>Last Updated</Table.Th>
          <Table.Th>Actions</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {rows.length > 0 ? (
          rows
        ) : (
          <Table.Tr style={{ textAlign: "center" }}>
            <Table.Td colSpan={5}>
              <Text ta="center" c="dimmed" py="xl">
                No quizzes found matching your criteria.
              </Text>
            </Table.Td>
          </Table.Tr>
        )}
      </Table.Tbody>
    </Table>
  );
}
