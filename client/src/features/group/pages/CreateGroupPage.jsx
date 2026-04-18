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
import { useForm } from "@mantine/form";
import { createGroup } from "../api";

export default function CreateGroup() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  // Initialize form
  const form = useForm({
    initialValues: {
      name: "",
      description: "",
    },
    validate: {
      name: (value) =>
        value.length < 3 ? "Group name must be at least 3 characters" : null,
    },
  });

  const handleCreate = async (values) => {
    setLoading(true);
    if (form.validate().hasErrors) {
      setLoading(false);
      return;
    }

    try {
      const { _id: groupId } = await createGroup(values);
      form.reset();
      navigate(`/group/edit-group/${groupId}`);
    } catch (errors) {
      ShowNotification({
        title: "Error",
        message: error.message || "Failed to create quiz",
        type: "error",
      });
      console.error("Failed to create quiz:", error);
    } finally {
      setLoading(false);
    }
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
          <form onSubmit={form.onSubmit(handleCreate)}>
            <Stack gap="md">
              <TextInput
                label="Group Name"
                placeholder="e.g. Advanced React Study Group"
                required
                disabled={loading}
                {...form.getInputProps("name")}
              />
              <Textarea
                label="Description"
                placeholder="What is the purpose of this group?"
                minRows={3}
                disabled={loading}
                {...form.getInputProps("description")}
              />

              <Button
                fullWidth
                mt="md"
                size="md"
                type="submit"
                leftSection={<IconUsersPlus size={20} />}
                loading={loading}
              >
                Create Group
              </Button>
            </Stack>
          </form>
        </Paper>
      </Stack>
    </Container>
  );
}
