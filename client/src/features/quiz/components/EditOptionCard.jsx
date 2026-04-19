import { useState, useEffect } from "react";
import { Group, TextInput, Button, Radio } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { Paper, Stack, Text } from "@mantine/core";

/* =========================
   OPTION CARD (LOCAL STATE + DEBOUNCE)
========================= */
export default function EditOptionCard({
  key,
  opt,
  onChange,
  onDelete,
  onCorrect,
}) {
  const [text, setText] = useState(opt.content);

  useEffect(() => {
    setText(opt.content);
  }, [opt.content]);

  useEffect(() => {
    const timer = setTimeout(() => {
      onChange(text);
    }, 250);

    return () => clearTimeout(timer);
  }, [text]);

  console.log(key);

  return (
    <Group>
      <Radio value={opt.temId} onChange={onCorrect} />

      <TextInput
        style={{ flex: 1 }}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <Button size="xs" color="red" variant="subtle" onClick={onDelete}>
        <IconTrash size={14} />
      </Button>
    </Group>
  );
}
