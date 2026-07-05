import { Paper, Group, Text, Button } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";

/**
 * DeleteGroup component renders the "Danger Zone" UI for group deletion.
 * It triggers a confirmation modal managed by the parent component.
 *
 * @param {boolean} loading - Loading state of the deletion process
 * @param {Function} setDeleteModalOpened - Function to open the confirmation dialog
 */
export default function DeleteGroup({ loading, setDeleteModalOpened }) {
  return (
    <Paper
      withBorder
      p="md"
      radius="md"
      style={{ borderColor: "var(--mantine-color-red-outline)" }}
    >
      <Group justify="space-between">
        <div>
          <Text fw={500}>Delete Group</Text>
          <Text size="xs" c="dimmed">
            Once you delete a group, there is no going back. Please be certain.
          </Text>
        </div>
        <Button
          color="red"
          variant="light"
          leftSection={<IconTrash size={18} />}
          onClick={() => setDeleteModalOpened(true)}
          loading={loading}
        >
          Delete Group
        </Button>
      </Group>
    </Paper>
  );
}
