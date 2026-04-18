import {
  Modal,
  NumberInput,
  Switch,
  Select,
  Button,
  Textarea,
  Stack,
  Group,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useState } from "react";
import { IconPlus } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import LoadingState from "../../../components/ui/LoadingState";
import { generateQuestions } from "../api";
import ShowNotification from "../../../components/ui/ShowNotification";

export default function GenerateQuestionModal({
  opened,
  onClose,
  questions,
  setQuestions,
  loading,
  setLoading,
}) {
  const navigate = useNavigate();

  // Initialize form
  const form = useForm({
    initialValues: {
      topic: "",
      questionCount: 5,
    },
    validate: {
      topic: (value) =>
        !value || value.length > 500
          ? "Topic is required and must be under 500 characters"
          : null,
      questionCount: (value) =>
        value < 1 || value > 10 ? "Count must be between 1 and 10" : null,
    },
  });

  const handleGenerateQuestions = async (values) => {
    setLoading(true);
    if (form.validate().hasErrors) {
      setLoading(false);
      return;
    }

    try {
      const generatedQuestions = await generateQuestions(
        values.topic,
        values.questionCount,
      );

      setQuestions([...questions, ...generatedQuestions.questions]);
      ShowNotification({
        title: "Success",
        message:
          "Questions generated successfully! They have been added to the last of your quiz.",
        type: "success",
      });
      onClose();
    } catch (errors) {
      ShowNotification({
        title: "Error",
        message: "Failed to generate questions",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingState message="Generating questions..." />;
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Generate AI Quiz"
      centered
      radius="md"
    >
      <form onSubmit={form.onSubmit(handleGenerateQuestions)}>
        <Stack>
          <Textarea
            label="Topic"
            placeholder="e.g. Quantum Physics basics or React Hooks"
            required
            maxLength={500}
            {...form.getInputProps("topic")}
          />

          <NumberInput
            label="Number of Questions"
            placeholder="Max 10"
            max={10}
            min={1}
            required
            {...form.getInputProps("questionCount")}
          />

          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={loading}
              leftSection={<IconPlus size={18} />}
            >
              Generate Quiz
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
