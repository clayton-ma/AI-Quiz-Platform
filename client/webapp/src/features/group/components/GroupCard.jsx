import { Card, Group, Badge, Text, Title, Button } from "@mantine/core";
import { IconShieldCheck, IconUsers, IconSettings } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";

/**
 * GroupCards component displays a summary of a group's information.
 * It shows the user's role (Admin/Member), member count, and provides
 * navigation to management features if the user is an admin.
 *
 * @param {Object} props
 * @param {Object} props.group - The group data object
 */
export default function GroupCards({ group }) {
  const navigate = useNavigate();
  // Check if the current user has admin privileges for this specific group
  const isAdmin = !!group.isAdmin;

  return (
    <Card withBorder shadow="sm" radius="md" p="lg">
      <Group justify="space-between" mb="xs">
        <Badge
          // Visual distinction between Admin and Member roles
          color={isAdmin ? "blue" : "gray"}
          variant="light"
          leftSection={isAdmin && <IconShieldCheck size={12} />}
        >
          {isAdmin ? "ADMIN" : "MEMBER"}
        </Badge>

        {/* Display total number of members in the group */}
        <Group gap={5}>
          <IconUsers size={16} color="gray" />
          <Text size="xs" c="dimmed">
            {group.memberCount || 0} members
          </Text>
        </Group>
      </Group>

      <Title order={4} mb="sm">
        {group.name}
      </Title>

      <Group justify="flex-end" mt="auto">
        {/* Admins can navigate to the edit page, members have read-only status */}
        {isAdmin ? (
          <Button
            variant="light"
            leftSection={<IconSettings size={16} />}
            onClick={() => navigate(`/group/edit-group/${group._id}`)}
          >
            Manage Group
          </Button>
        ) : (
          <Button variant="subtle" color="gray" disabled>
            View Only
          </Button>
        )}
      </Group>
    </Card>
  );
}
