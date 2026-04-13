import React, { useState } from "react";
import {
  TextInput,
  Textarea,
  Button,
  Group,
  ActionIcon,
  Stack,
  Title,
  Card,
  Divider,
  Paper,
  Container,
  Badge,
  Avatar,
  Text,
} from "@mantine/core";
import {
  IconTrash,
  IconPlus,
  IconDeviceFloppy,
  IconUserPlus,
  IconShieldCheck,
} from "@tabler/icons-react";

export default function EditGroup() {
  const [groupDetails, setGroupDetails] = useState({
    name: "Study Group Alpha",
    description: "A group dedicated to mastering React and Mantine components.",
  });

  const [admins, setAdmins] = useState(["admin@example.com"]);
  const [members, setMembers] = useState([
    "user1@example.com",
    "user2@example.com",
  ]);
  const [newEmail, setNewEmail] = useState("");

  const handleAddMember = () => {
    if (newEmail && !members.includes(newEmail) && !admins.includes(newEmail)) {
      setMembers([...members, newEmail]);
      setNewEmail("");
    }
  };

  const promoteToAdmin = (email) => {
    setMembers(members.filter((m) => m !== email));
    setAdmins([...admins, email]);
  };

  const removeUser = (email, isAdmin) => {
    if (isAdmin) {
      setAdmins(admins.filter((a) => a !== email));
    } else {
      setMembers(members.filter((m) => m !== email));
    }
  };

  const handleSave = () => {
    console.log("Saving Group Details:", { ...groupDetails, admins, members });
  };

  return (
    <Container size="md" py="xl">
      <Stack gap="xl">
        <Group justify="space-between">
          <Title order={2}>Edit Group Settings</Title>
          <Button
            leftSection={<IconDeviceFloppy size={18} />}
            onClick={handleSave}
          >
            Save Changes
          </Button>
        </Group>

        {/* Group Info Section */}
        <Paper withBorder p="md" radius="md">
          <Stack gap="sm">
            <Title order={4}>General Information</Title>
            <TextInput
              label="Group Name"
              placeholder="Enter group name"
              value={groupDetails.name}
              onChange={(e) =>
                setGroupDetails({ ...groupDetails, name: e.target.value })
              }
              required
            />
            <Textarea
              label="Description"
              placeholder="What is this group about?"
              value={groupDetails.description}
              onChange={(e) =>
                setGroupDetails({
                  ...groupDetails,
                  description: e.target.value,
                })
              }
              minRows={3}
            />
          </Stack>
        </Paper>

        <Divider label="Manage Members" labelPosition="center" />

        {/* Add Member Input */}
        <Paper withBorder p="md" radius="md">
          <Group align="flex-end">
            <TextInput
              label="Add Member by Email"
              placeholder="example@email.com"
              style={{ flex: 1 }}
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
            />
            <Button
              leftSection={<IconUserPlus size={18} />}
              onClick={handleAddMember}
            >
              Invite
            </Button>
          </Group>
        </Paper>

        {/* User Lists */}
        <Stack gap="md">
          <Title order={5}>Admins ({admins.length})</Title>
          {admins.map((email) => (
            <Card key={email} withBorder padding="sm" radius="md">
              <Group justify="space-between">
                <Group>
                  <Avatar color="blue" radius="xl">
                    <IconShieldCheck size={20} />
                  </Avatar>
                  <Text size="sm" fw={500}>
                    {email}
                  </Text>
                  <Badge color="blue" variant="light">
                    Admin
                  </Badge>
                </Group>
                <ActionIcon
                  color="red"
                  variant="subtle"
                  onClick={() => removeUser(email, true)}
                  disabled={admins.length === 1}
                >
                  <IconTrash size={16} />
                </ActionIcon>
              </Group>
            </Card>
          ))}

          <Title order={5} mt="md">
            Members ({members.length})
          </Title>
          {members.length === 0 && (
            <Text c="dimmed" size="sm">
              No members yet.
            </Text>
          )}
          {members.map((email) => (
            <Card key={email} withBorder padding="sm" radius="md">
              <Group justify="space-between">
                <Group>
                  <Avatar radius="xl" />
                  <Text size="sm">{email}</Text>
                </Group>
                <Group>
                  <Button
                    variant="light"
                    size="xs"
                    leftSection={<IconShieldCheck size={14} />}
                    onClick={() => promoteToAdmin(email)}
                  >
                    Make Admin
                  </Button>
                  <ActionIcon
                    color="red"
                    variant="subtle"
                    onClick={() => removeUser(email, false)}
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Group>
              </Group>
            </Card>
          ))}
        </Stack>
      </Stack>
    </Container>
  );
}
