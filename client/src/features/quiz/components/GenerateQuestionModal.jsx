import {
  Modal,
  NumberInput,
  Button,
  Textarea,
  Stack,
  Group,
} from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import LoadingState from "../../../components/ui/LoadingState";

/**
 * GenerateQuestionModal provides an interface for users to input topics
 * and specify the number of questions they want the AI to generate for a quiz.
 */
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
  // Handle form submission and trigger the generation callback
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
        /* Show loading state while AI is processing the request */
        <LoadingState py="xl" message="AI is generating your questions..." />
      ) : (
        <form onSubmit={handleSubmit}>
          <Stack>
            {/* Input for the subject matter of the quiz */}
            <Textarea
              label="Topic"
              placeholder="e.g. Quantum Physics basics or React Hooks"
              required
              maxLength={500}
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
            />

            {/* Limit the number of questions to prevent API timeouts or excessive costs */}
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
