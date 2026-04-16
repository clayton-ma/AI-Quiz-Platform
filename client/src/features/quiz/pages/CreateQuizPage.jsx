import {
  TextInput,
  Textarea,
  Switch,
  MultiSelect,
  Button,
  Stack,
  Group,
  Container,
  Paper,
  Title,
  ActionIcon,
  Select,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useState } from "react";
import { IconPlus, IconArrowLeft } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import { createQuiz } from "../api";
import { fetchGroups } from "../../group/api";
import { useEffect } from "react";

/**
 * CreateQuiz component provides a standalone page for users to initialize a new quiz.
 */
export default function CreateQuiz() {
  const [loading, setLoading] = useState(false);
  const [groupsData, setGroupsData] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const loadGroups = async () => {
      try {
        setLoading(true);
        const { groups: adminGroups } = await fetchGroups({ role: "admin" });
        console.log(adminGroups);
        if (adminGroups) {
          setGroupsData(
            adminGroups.map((g) => ({
              value: g._id,
              name: g.name,
            })),
          );
        }
      } catch (error) {
        console.error("Failed to fetch groups:", error);
      } finally {
        setLoading(false);
      }
    };
    loadGroups();
  }, []);

  const adminGroups = groupsData.map((g) => ({
    value: g.value,
    label: g.name,
  }));

  const form = useForm({
    initialValues: {
      name: "",
      description: "",
      status: "draft",
      instant_result: true,
      groupIds: [],
    },
    validate: {
      name: (value) =>
        value.length < 3 ? "Title must be at least 3 characters" : null,
      groupIds: (value) =>
        value.length === 0 ? "Please select at least one group" : null,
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
    <Container size="sm" py="xl">
      <Stack gap="lg">
        <Group>
          <ActionIcon variant="subtle" onClick={() => navigate("/quiz")}>
            <IconArrowLeft size={20} />
          </ActionIcon>
          <Title order={2}>Create New Quiz</Title>
        </Group>

        <Paper withBorder p="xl" radius="md" shadow="sm">
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack gap="md">
              <TextInput
                label="Quiz Title"
                placeholder="Initial Quiz Title"
                required
                disabled={loading}
                {...form.getInputProps("name")}
              />

              <Textarea
                label="Description"
                placeholder="Description of the quiz"
                minRows={3}
                disabled={loading}
                {...form.getInputProps("description")}
              />

              <MultiSelect
                label="Assign to Groups"
                placeholder="Select one or more groups"
                data={adminGroups}
                required
                disabled={loading}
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
                {...form.getInputProps("groupIds")}
              />

              <Select
                label="Status"
                data={[
                  { value: "draft", label: "Draft" },
                  { value: "published", label: "Published" },
                ]}
                disabled={loading}
                {...form.getInputProps("status")}
              />

              <Switch
                label="Show instant results to students"
                disabled={loading}
                {...form.getInputProps("instant_result", { type: "checkbox" })}
              />

              <Group justify="flex-end" mt="md">
                <Button
                  fullWidth
                  size="md"
                  type="submit"
                  loading={loading}
                  disabled={loading}
                  leftSection={<IconPlus size={20} />}
                >
                  Create Quiz
                </Button>
              </Group>
            </Stack>
          </form>
        </Paper>
      </Stack>
    </Container>
  );
}
