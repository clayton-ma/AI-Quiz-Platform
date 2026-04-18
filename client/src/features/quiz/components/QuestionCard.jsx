import { useState, useEffect } from "react";
import { Group, TextInput, Button, Radio } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import OptionCard from "./OptionCard";
import { Paper, Stack, Text } from "@mantine/core";

/* =========================
   QUESTION CARD (LOCAL STATE)
========================= */
export default function QuestionCard({ q, index, dispatch }) {
  const [local, setLocal] = useState(q);

  useEffect(() => {
    setLocal(q);
  }, [q]);

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch({ type: "SYNC_QUESTION", payload: local });
    }, 300);

    return () => clearTimeout(timer);
  }, [local]);

  const updateContent = (value) => {
    setLocal((prev) => ({ ...prev, content: value }));
  };

  const updateOption = (optId, value) => {
    setLocal((prev) => ({
      ...prev,
      options: prev.options.map((o) =>
        o._id === optId ? { ...o, content: value } : o,
      ),
    }));
  };

  const setCorrect = (optId) => {
    setLocal((prev) => ({
      ...prev,
      options: prev.options.map((o) => ({
        ...o,
        is_correct: o._id === optId,
      })),
    }));
  };

  const addOption = () => {
    if (local.options.length >= 4) return;

    setLocal((prev) => ({
      ...prev,
      options: [
        ...prev.options,
        { _id: crypto.randomUUID(), content: "", is_correct: false },
      ],
    }));
  };

  const deleteOption = (optId) => {
    setLocal((prev) => {
      const updated = prev.options.filter((o) => o._id !== optId);

      if (!updated.some((o) => o.is_correct) && updated.length) {
        updated[0].is_correct = true;
      }

      return { ...prev, options: updated };
    });
  };

  return (
    <Paper withBorder p="md" radius="md">
      <Group justify="space-between">
        <Text fw={600}>Question {index + 1}</Text>

        <Button
          size="xs"
          color="red"
          variant="light"
          onClick={() => dispatch({ type: "DELETE_QUESTION", payload: q._id })}
        >
          <IconTrash size={14} />
        </Button>
      </Group>

      <TextInput
        mt="sm"
        value={local.content}
        onChange={(e) => updateContent(e.target.value)}
      />

      <Text size="sm" mt="md" mb="xs">
        Options
      </Text>

      <Radio.Group
        value={local.options.find((o) => o.is_correct)?._id}
        onChange={setCorrect}
      >
        <Stack gap="xs">
          {local.options.map((opt) => (
            <OptionCard
              key={opt._id}
              opt={opt}
              onChange={(val) => updateOption(opt._id, val)}
              onDelete={() => deleteOption(opt._id)}
              onCorrect={() => setCorrect(opt._id)}
            />
          ))}
        </Stack>
      </Radio.Group>

      <Button
        mt="sm"
        size="xs"
        disabled={local.options.length >= 4}
        onClick={addOption}
      >
        Add Option
      </Button>
    </Paper>
  );
}
