import {
  Modal,
  TextInput,
  Textarea,
  Switch,
  Select,
  Button,
  Stack,
  Group,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useState } from "react";
import { IconUsersPlus } from "@tabler/icons-react";

import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { createGroup } from "../api";

/**
 * CreateQuizModal component provides a dialog for users to initialize a new quiz.
 *
 * @param {boolean} opened - Controls modal visibility
 * @param {Function} onClose - Callback to close the modal
 * @param {Array} groups - List of groups the user can assign the quiz to [{ value: id, label: name }]
 * @param {Function} onSubmit - Callback function that receives the form values
 */
export default function CreateGroupModal({ opened, onClose }) {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Initialize form
  const form = useForm({
    initialValues: {
      name: "",
    },
    validate: {
      name: (value) =>
        value.trim().length < 3
          ? "Group name must be at least 3 characters"
          : null,
    },
  });

  const handleCreate = async (values) => {
    setLoading(true);

    if (form.validate().hasErrors) {
      setLoading(false);
      return;
    }

    try {
      const { groupId } = await createGroup(values);
      form.reset();
      navigate(`/group/edit-group/${groupId}`);
    } catch (errors) {
      ShowNotification({
        title: "Error",
        message: error.message || "Failed to create group",
        type: "error",
      });
      console.error("Failed to create group:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Create New Group"
      centered
      radius="md"
    >
      <form onSubmit={form.onSubmit(handleCreate)}>
        <Stack gap="md">
          <TextInput
            label="Group Name"
            placeholder="e.g. Advanced React Study Group"
            required
            disabled={loading}
            {...form.getInputProps("name")}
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
    </Modal>
  );
}
