import { useState, useEffect } from "react";
import {
  Group,
  TextInput,
  Button,
  Radio,
  Paper,
  Stack,
  Text,
  ActionIcon,
  Tooltip,
} from "@mantine/core";
import { IconTrash, IconPlus } from "@tabler/icons-react";
import EditOptionCard from "./EditOptionCard";

/**
 * EditQuestionCard component handles the editing of a single quiz question.
 * It manages local state for question content and options, then syncs changes
 * back to the parent reducer using a debounced effect to optimize performance.
 *
 * @param {Object} q - The question object
 * @param {number} index - The display index of the question
 * @param {Function} dispatch - Reducer dispatch function from EditQuizPage
 */
export default function EditQuestionCard({ q, index, dispatch }) {
  // Local state to manage question data before syncing to parent
  const [local, setLocal] = useState(q);

  // Keep local state in sync with props (important for initial load and AI generation)
  useEffect(() => {
    setLocal(q);
  }, [q]);

  // Debounce the dispatch to the parent reducer to prevent performance lag on typing
  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch({ type: "SYNC_QUESTION", payload: local });
    }, 300);

    return () => clearTimeout(timer);
  }, [local]);

  // Update the question text
  const updateContent = (value) => {
    setLocal((prev) => ({ ...prev, content: value }));
  };

  // Update a specific option's text
  const updateOption = (optId, value) => {
    setLocal((prev) => ({
      ...prev,
      options: prev.options.map((o) =>
        o.temId === optId ? { ...o, content: value } : o,
      ),
    }));
  };

  // Set an option as the correct answer and unset others
  const setCorrect = (optId) => {
    setLocal((prev) => ({
      ...prev,
      options: prev.options.map((o) => ({
        ...o,
        is_correct: o.temId === optId,
      })),
    }));
  };

  // Add a new option (limit to 4 for standard MCQ)
  const addOption = () => {
    if (local.options.length >= 4) return;

    setLocal((prev) => ({
      ...prev,
      options: [
        ...prev.options,
        { temId: crypto.randomUUID(), content: "", is_correct: false },
      ],
    }));
  };

  // Remove an option and ensure at least one is marked correct if any remain
  const deleteOption = (optId) => {
    setLocal((prev) => {
      const updated = prev.options.filter((o) => o.temId !== optId);

      // If we deleted the correct answer, default the first remaining option to correct
      if (!updated.some((o) => o.is_correct) && updated.length) {
        updated[0].is_correct = true;
      }

      return { ...prev, options: updated };
    });
  };

  // UI for editing a question, its options, and managing correct answers and deletions
  return (
    <Paper withBorder p="md" radius="md">
      <Group justify="space-between">
        <Text fw={600}>Question {index + 1}</Text>

        {/* Delete Question Button */}
        <Button
          size="xs"
          color="red"
          variant="light"
          onClick={() =>
            dispatch({ type: "DELETE_QUESTION", payload: q.temId })
          }
        >
          <IconTrash size={14} />
        </Button>
      </Group>

      {/* Question Content Input */}
      <TextInput
        mt="sm"
        value={local.content}
        onChange={(e) => updateContent(e.target.value)}
      />

      <Text size="sm" mt="md" mb="xs">
        Options
      </Text>

      {/* Option Cards */}
      <Radio.Group
        value={local.options.find((o) => o.is_correct)?.temId}
        onChange={setCorrect}
      >
        <Stack gap="xs">
          {local.options.map((opt) => (
            <EditOptionCard
              key={opt.temId}
              opt={opt}
              onChange={(val) => updateOption(opt.temId, val)}
              onDelete={() => deleteOption(opt.temId)}
              onCorrect={() => setCorrect(opt.temId)}
            />
          ))}
        </Stack>
      </Radio.Group>

      <Button
        mt="sm"
        size="xs"
        variant="light"
        leftSection={<IconPlus size={14} />}
        disabled={local.options.length >= 4}
        onClick={addOption}
      >
        Add Option
      </Button>
    </Paper>
  );
}
