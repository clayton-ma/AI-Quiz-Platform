import {
  Paper,
  Group,
  TextInput,
  Button,
  Stack,
  Title,
  Text,
} from "@mantine/core";
import { IconUserPlus } from "@tabler/icons-react";
import GroupUserCard from "./GroupUserCard";

/**
 * ManageGroupMembers component extracted from EditGroup to handle member listing and invitation.
 */
export default function ManageGroupMembers({
  newEmailProps,
  admins,
  members,
  handleAddMember,
  removeUser,
  promoteToAdmin,
}) {
  return (
    <>
      {/* Member Invitation */}
      <Paper withBorder p="md" radius="md">
        <Group align="flex-end">
          <TextInput
            label="Add Member by Email"
            placeholder="example@email.com"
            style={{ flex: 1 }}
            {...newEmailProps}
          />
          <Button
            leftSection={<IconUserPlus size={18} />}
            onClick={handleAddMember}
          >
            Add
          </Button>
        </Group>
      </Paper>

      {/* Role Management Lists */}
      <Stack gap="md">
        <Title order={5}>Admins ({admins?.length || 0})</Title>
        {admins.map((admin) => (
          <GroupUserCard
            key={admin.email}
            role="admin"
            email={admin.email}
            firstname={admin.firstname}
            lastname={admin.lastname}
            removeUser={removeUser}
            canRemove={true}
          />
        ))}

        <Title order={5} mt="md">
          Members ({members?.length || 0})
        </Title>
        {members?.length === 0 && (
          <Text c="dimmed" size="sm">
            No members yet.
          </Text>
        )}
        {members.map((member) => (
          <GroupUserCard
            key={member.email}
            role="member"
            email={member.email}
            firstname={member.firstname}
            lastname={member.lastname}
            removeUser={removeUser}
            promoteToAdmin={promoteToAdmin}
            canRemove={true}
          />
        ))}
      </Stack>
    </>
  );
}
