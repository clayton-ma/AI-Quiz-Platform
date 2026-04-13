import { Table, Text } from "@mantine/core";
import QuizRow from "./QuizRow";

/**
 * QuizTable component renders a Mantine Table containing a list of quizzes.
 * It handles the layout of the quiz list and displays a fallback message if no data is available.
 *
 * @param {Object[]} filteredQuizzes - Array of quiz objects to be displayed in the table.
 */
export default function QuizTable({ filteredQuizzes }) {
  return (
    <Table verticalSpacing="sm" highlightOnHover>
      <Table.Thead>
        <Table.Tr>
          {/* Table Headers: Define the structure of the quiz list */}
          <Table.Th>Quiz Name</Table.Th>
          {/* <Table.Th>Your Score</Table.Th> */}
          <Table.Th>Status</Table.Th>
          <Table.Th>Group</Table.Th>
          <Table.Th>Last Updated</Table.Th>
          <Table.Th>Actions</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {/* Conditional rendering: Map through quizzes if they exist, otherwise show empty state */}
        {filteredQuizzes && filteredQuizzes.length > 0 ? (
          filteredQuizzes.map((quiz) => <QuizRow key={quiz._id} {...quiz} />)
        ) : (
          <Table.Tr style={{ textAlign: "center" }}>
            {/* colSpan matches the number of Th elements above */}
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
