import { Table, Text } from "@mantine/core";
import AttemptRow from "./AttemptRow";

/**
 * AttemptTable component renders a Mantine Table containing a list of quiz attempts.
 * It handles the layout of the attempt list and displays a fallback message if no data is available.
 *
 * @param {Object[]} attempts - Array of attempt objects to be displayed in the table.
 */
export default function AttemptTable({ attempts }) {
  return (
    <Table verticalSpacing="sm" highlightOnHover>
      <Table.Thead>
        <Table.Tr>
          {/* Table Headers: Define the structure of the attempt list */}
          {/* <Table.Th>Quiz Name</Table.Th> */}
          <Table.Th>Status</Table.Th>
          <Table.Th>Last Updated</Table.Th>
          <Table.Th>Correct Question</Table.Th>
          {/* <Table.Th>Group</Table.Th> */}
          <Table.Th>Actions</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {/* Conditional rendering: Map through attempts if they exist, otherwise show empty state */}
        {attempts && attempts.length > 0 ? (
          attempts.map((attempt) => (
            <AttemptRow key={attempt._id} {...attempt} />
          ))
        ) : (
          <Table.Tr style={{ textAlign: "center" }}>
            {/* colSpan matches the number of Th elements above */}
            <Table.Td colSpan={5}>
              <Text ta="center" c="dimmed" py="xl">
                No attempts found matching your criteria.
              </Text>
            </Table.Td>
          </Table.Tr>
        )}
      </Table.Tbody>
    </Table>
  );
}
