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
import ShowErrorNotification from "@/components/ui/ShowErrorNotification";
import ShowNotification from "../../../components/ui/ShowNotification";

export default function GenerateQuestionModal({
  opened,
  onClose,
  topics,
  setTopics,
  numQuestions,
  setNumQuestions,
  onGenerate,
  loading,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!topics.trim()) return;
    onGenerate();
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Generate AI Quiz"
      centered
      radius="md"
    >
      {loading ? (
        <LoadingState py="xl" message="AI is generating your questions..." />
      ) : (
        <form onSubmit={handleSubmit}>
          <Stack>
            <Textarea
              label="Topic"
              placeholder="e.g. Quantum Physics basics or React Hooks"
              required
              maxLength={500}
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
            />

            <NumberInput
              label="Number of Questions"
              placeholder="Max 10"
              max={10}
              min={1}
              required
              value={numQuestions}
              onChange={setNumQuestions}
            />

            <Group justify="flex-end" mt="md">
              <Button variant="subtle" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" leftSection={<IconPlus size={18} />}>
                Generate Questions
              </Button>
            </Group>
          </Stack>
        </form>
      )}
    </Modal>
  );
}
