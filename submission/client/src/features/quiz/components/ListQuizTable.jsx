import { Table, Text } from "@mantine/core";
import ListQuizRow from "./ListQuizRow";

/**
 * ListQuizTable component renders a structured Mantine Table for quiz data.
 * It serves as a container for ListQuizRow components and handles empty states.
 *
 * @param {Object[]} props.filteredQuizzes - Array of quiz objects to be displayed.
 */
export default function ListQuizTable({ filteredQuizzes }) {
  return (
    <Table verticalSpacing="sm" highlightOnHover>
      <Table.Thead>
        <Table.Tr>
          {/* Table Headers: Define the metadata columns for the quiz list */}
          <Table.Th>Quiz Name</Table.Th>
          <Table.Th>Status</Table.Th>
          <Table.Th>Group</Table.Th>
          <Table.Th>Last Updated</Table.Th>
          <Table.Th>Actions</Table.Th>
        </Table.Tr>
      </Table.Thead>

      <Table.Tbody>
        {/* Conditional rendering: Map through quizzes if data exists, otherwise show a fallback message */}
        {filteredQuizzes && filteredQuizzes.length > 0 ? (
          filteredQuizzes.map((quiz) => (
            <ListQuizRow key={quiz._id} {...quiz} />
          ))
        ) : (
          <Table.Tr>
            {/* colSpan matches the number of Th elements above to center the text */}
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
