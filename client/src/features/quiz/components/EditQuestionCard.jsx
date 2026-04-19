import { useState, useEffect } from "react";
import { Group, TextInput, Button, Radio } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import EditOptionCard from "./EditOptionCard";
import { Paper, Stack, Text } from "@mantine/core";

/* =========================
   QUESTION CARD (LOCAL STATE)
========================= */
export default function EditQuestionCard({ q, index, dispatch }) {
  const [local, setLocal] = useState(q);
  console.log(q);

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
        o.temId === optId ? { ...o, content: value } : o,
      ),
    }));
  };

  const setCorrect = (optId) => {
    setLocal((prev) => ({
      ...prev,
      options: prev.options.map((o) => ({
        ...o,
        is_correct: o.temId === optId,
      })),
    }));
  };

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

  const deleteOption = (optId) => {
    setLocal((prev) => {
      const updated = prev.options.filter((o) => o.temId !== optId);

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
          onClick={() =>
            dispatch({ type: "DELETE_QUESTION", payload: q.temId })
          }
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
        disabled={local.options.length >= 4}
        onClick={addOption}
      >
        Add Option
      </Button>
    </Paper>
  );
}
