import { Modal, Button, Group, Text, Stack } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";

/**
 * A reusable confirmation modal using Mantine.
 *
 * @param {boolean} opened - Whether the modal is visible
 * @param {Function} onClose - Function to call when closing without confirming
 * @param {Function} onConfirm - Function to call when user confirms action
 * @param {string} title - Modal title
 * @param {string} message - Description of the action being confirmed
 * @param {string} confirmLabel - Text for the confirmation button
 * @param {string} confirmColor - Mantine color for the confirmation button (e.g., 'red', 'blue')
 * @param {boolean} loading - Loading state for the confirm button
 */
export default function ConfirmDialog({
  opened,
  onClose,
  onConfirm,
  title = "Confirm Action",
  message = "Are you sure you want to proceed? This action might be irreversible.",
  confirmLabel = "Confirm",
  confirmColor = "red",
  loading = false,
}) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={title}
      centered
      radius="md"
      withCloseButton={!loading}
      closeOnClickOutside={!loading}
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {message}
        </Text>
        <Group justify="flex-end" mt="md">
          <Button variant="subtle" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button color={confirmColor} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
