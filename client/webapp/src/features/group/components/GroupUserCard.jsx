import {
  Card,
  Group,
  Avatar,
  Text,
  Badge,
  Stack,
  ActionIcon as MantineActionIcon,
  Button,
} from "@mantine/core";
import { IconShieldCheck, IconTrash } from "@tabler/icons-react";

/**
 * GroupUserCard component displays individual user information within a group management context.
 * It provides actions to promote members to admin or remove users from the group.
 *
 * @param {string} role - The role of the user ('admin' or 'member')
 * @param {string} firstname - User's first name
 * @param {string} lastname - User's last name
 * @param {string} email - User's email address (used as unique identifier)
 * @param {Function} removeUser - Callback function to handle user removal
 * @param {Function} promoteToAdmin - Callback function to upgrade a member to admin status
 * @param {boolean} canRemove - Flag to determine if an admin can be removed (e.g., preventing 0 admins)
 */
export default function GroupUserCard({
  role,
  firstname,
  lastname,
  email,
  removeUser,
  promoteToAdmin,
  canRemove,
}) {
  const isAdmin = role === "admin";

  return (
    <Card key={email} withBorder padding="sm" radius="md">
      <Group justify="space-between">
        {/* User Identity Section: Displays Avatar and Name/Email */}
        <Group>
          <Avatar color={isAdmin ? "blue" : "gray"} radius="xl">
            {/* Show shield icon for admins to distinguish roles visually */}
            {isAdmin && <IconShieldCheck size={20} />}
          </Avatar>
          <Stack gap={0}>
            <Text size="sm" fw={500} style={{ lineHeight: 1.2 }}>
              {firstname || lastname
                ? `${firstname} ${lastname}`
                : "Pending User"}
            </Text>
            <Text size="xs" c="dimmed">
              {email}
            </Text>
          </Stack>
        </Group>

        {/* Action Buttons Section */}
        <Group>
          {/* Only show "Make Admin" button for regular members */}
          {!isAdmin && (
            <Button
              variant="light"
              size="xs"
              leftSection={<IconShieldCheck size={14} />}
              onClick={() => promoteToAdmin(email)}
            >
              Make Admin
            </Button>
          )}
          {/* Trash icon for removal; disabled based on canRemove prop (e.g., preventing 0 admins) */}
          <MantineActionIcon
            color="red"
            variant="subtle"
            onClick={() => removeUser(email, isAdmin)}
            disabled={isAdmin && !canRemove}
            aria-label="Remove user"
          >
            <IconTrash size={16} />
          </MantineActionIcon>
        </Group>
      </Group>
    </Card>
  );
}
