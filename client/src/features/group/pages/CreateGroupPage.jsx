import React, { useState } from "react";
import {
  TextInput,
  Textarea,
  Button,
  Group,
  Stack,
  Title,
  Paper,
  Container,
  Divider,
  Text,
  ActionIcon,
  Tooltip,
} from "@mantine/core";
import {
  IconPlus,
  IconArrowLeft,
  IconUsersPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";

export default function CreateGroup() {
  const navigate = useNavigate();
  const [groupData, setGroupData] = useState({
    name: "",
    description: "",
  });
  const [inviteEmails, setInviteEmails] = useState([""]);

  const handleAddEmailField = () => {
    setInviteEmails([...inviteEmails, ""]);
  };

  const handleEmailChange = (index, value) => {
    const newEmails = [...inviteEmails];
    newEmails[index] = value;
    setInviteEmails(newEmails);
  };

  const handleRemoveEmail = (index) => {
    setInviteEmails(inviteEmails.filter((_, i) => i !== index));
  };

  const handleCreate = () => {
    console.log("Creating Group:", {
      ...groupData,
      invites: inviteEmails.filter((e) => e !== ""),
    });
    // Logic for API call would go here
    navigate("/group");
  };

  return (
    <Container size="sm" py="xl">
      <Stack gap="lg">
        <Group>
          <ActionIcon variant="subtle" onClick={() => navigate("/group")}>
            <IconArrowLeft size={20} />
          </ActionIcon>
          <Title order={2}>Create New Group</Title>
        </Group>

        <Paper withBorder p="xl" radius="md" shadow="sm">
          <Stack gap="md">
            <TextInput
              label="Group Name"
              placeholder="e.g. Advanced React Study Group"
              required
              value={groupData.name}
              onChange={(e) =>
                setGroupData({ ...groupData, name: e.target.value })
              }
            />
            <Textarea
              label="Description"
              placeholder="What is the purpose of this group?"
              minRows={3}
              value={groupData.description}
              onChange={(e) =>
                setGroupData({ ...groupData, description: e.target.value })
              }
            />

            <Divider my="sm" label="Invite Members" labelPosition="center" />

            <Text size="sm" fw={500} mb={-10}>
              Initial Members (Optional)
            </Text>
            {inviteEmails.map((email, index) => (
              <Group key={index} gap="xs">
                <TextInput
                  placeholder="colleague@example.com"
                  style={{ flex: 1 }}
                  value={email}
                  onChange={(e) => handleEmailChange(index, e.target.value)}
                />
                {inviteEmails.length > 1 && (
                  <ActionIcon
                    color="red"
                    variant="light"
                    onClick={() => handleRemoveEmail(index)}
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                )}
              </Group>
            ))}

            <Button
              variant="subtle"
              leftSection={<IconPlus size={16} />}
              onClick={handleAddEmailField}
              size="xs"
              compact
            >
              Add another invite
            </Button>

            <Button
              fullWidth
              mt="md"
              size="md"
              leftSection={<IconUsersPlus size={20} />}
              onClick={handleCreate}
            >
              Create Group
            </Button>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
