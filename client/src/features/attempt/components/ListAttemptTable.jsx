import { Table, Text, Select, Group } from "@mantine/core";
import { ArrowsSort, Filter } from "tabler-icons-react";
import ListAttemptRow from "./ListAttemptRow";

/**
 * ListAttemptTable component renders a Mantine Table containing a list of quiz attempts.
 * It handles the layout of the attempt list and displays a fallback message if no data is available.
 *
 * @param {Object[]} attempts - Array of attempt objects to be displayed in the table.
 */
export default function ListAttemptTable({
  attempts,
  filterStatus,
  setFilterStatus,
  sortBy,
  setSortBy,
}) {
  return (
    <>
      <Group p="md" justify="flex-end">
        <Select
          placeholder="Filter by status"
          leftSection={<Filter size={16} />}
          data={["All", "Saved", "Submitted"]}
          value={filterStatus}
          onChange={setFilterStatus}
          style={{ width: 150 }}
        />
        <Select
          placeholder="Sort by"
          leftSection={<ArrowsSort size={16} />}
          data={[
            { value: "-updatedAt", label: "Newest First" },
            { value: "updatedAt", label: "Oldest First" },
            { value: "-score", label: "Highest Score" },
            { value: "score", label: "Lowest Score" },
          ]}
          value={sortBy}
          onChange={setSortBy}
          style={{ width: 180 }}
        />
      </Group>

      <Table verticalSpacing="sm" highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            {/* Table Headers: Define the structure of the attempt list */}
            <Table.Th
              style={{ cursor: "pointer" }}
              onClick={() =>
                setSortBy(sortBy === "status" ? "-status" : "status")
              }
            >
              Status
            </Table.Th>
            <Table.Th
              style={{ cursor: "pointer" }}
              onClick={() =>
                setSortBy(sortBy === "updatedAt" ? "-updatedAt" : "updatedAt")
              }
            >
              Last Updated
            </Table.Th>
            <Table.Th
              style={{ cursor: "pointer" }}
              onClick={() => setSortBy(sortBy === "score" ? "-score" : "score")}
            >
              # Correct
            </Table.Th>
            <Table.Th>Actions</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {/* Conditional rendering: Map through attempts if they exist, otherwise show empty state */}
          {attempts && attempts.length > 0 ? (
            attempts.map((attempt) => (
              <ListAttemptRow key={attempt._id} {...attempt} />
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
    </>
  );
}
