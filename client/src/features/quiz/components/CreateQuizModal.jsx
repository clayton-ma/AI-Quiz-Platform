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
import { IconPlus } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import { createQuiz } from "../api";
import { fetchGroups } from "../../group/api";
import { useEffect } from "react";

/**
 * CreateQuizModal component provides a dialog for users to initialize a new quiz.
 *
 * @param {boolean} opened - Controls modal visibility
 * @param {Function} onClose - Callback to close the modal
 * @param {Array} groups - List of groups the user can assign the quiz to [{ value: id, label: name }]
 * @param {Function} onSubmit - Callback function that receives the form values
 */
export default function CreateQuizModal({ opened, onClose }) {
  const [loading, setLoading] = useState(false);
  const [groupsData, setGroupsData] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const loadGroups = async () => {
      try {
        setLoading(true);
        const fetchedGroups = await fetchGroups();
        if (fetchedGroups) {
          setGroupsData(
            fetchedGroups.map((g) => ({
              value: g._id,
              name: g.name,
              role: g.role,
            })),
          );
        }
      } catch (error) {
        console.error("Failed to fetch groups:", error);
      } finally {
        setLoading(false);
      }
    };
    if (opened) loadGroups();
  }, [opened]);

  const adminGroups = groupsData
    .filter((g) => g.role === "admin")
    .map((g) => ({ value: g.value, label: g.name }));

  const form = useForm({
    initialValues: {
      name: "",
      description: "",
      status: "draft",
      instant_result: true,
      groupId: "",
    },
    validate: {
      name: (value) =>
        value.length < 3 ? "Title must be at least 3 characters" : null,
      groupId: (value) => (!value ? "Please select a group" : null),
    },
  });

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const { _id: quizId } = await createQuiz(values);
      form.reset();
      navigate(`/quiz/edit-quiz/${quizId}`);
    } catch (error) {
      console.error("Failed to create quiz:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Create New Quiz"
      centered
      radius="md"
    >
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <Stack>
          <TextInput
            label="Quiz Title"
            placeholder="Initial Quiz Title"
            required
            {...form.getInputProps("name")}
          />

          <Textarea
            label="Description"
            placeholder="Description of the quiz"
            {...form.getInputProps("description")}
          />

          <Select
            label="Assign to Group"
            placeholder="Select a group"
            data={adminGroups}
            required
            nothingFoundMessage={
              <Button
                variant="subtle"
                size="xs"
                onClick={() => navigate("/group/create-group")}
              >
                No admin groups found. Create one?
              </Button>
            }
            description={
              adminGroups.length === 0
                ? "You need to be an admin of a group to create a quiz."
                : null
            }
            {...form.getInputProps("groupId")}
          />

          <Select
            label="Status"
            data={[
              { value: "draft", label: "Draft" },
              { value: "published", label: "Published" },
            ]}
            {...form.getInputProps("status")}
          />

          <Switch
            label="Show instant results to students"
            {...form.getInputProps("instant_result", { type: "checkbox" })}
          />

          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={loading}
              disabled={loading}
              leftSection={<IconPlus size={18} />}
            >
              Create Quiz
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
