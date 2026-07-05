import { useState, useEffect } from "react";
import { Group, TextInput, ActionIcon, Radio } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";

/**
 * EditOptionCard component handles the individual option within a question.
 * It uses local state and debouncing to sync text changes back to the parent question state.
 *
 * @param {Object} opt - The option object containing temId and content
 * @param {Function} onChange - Callback to sync text changes
 * @param {Function} onDelete - Callback to remove this option
 * @param {Function} onCorrect - Callback to set this option as the correct answer
 */
export default function EditOptionCard({ opt, onChange, onDelete, onCorrect }) {
  // Local state for the option's text to prevent excessive updates to the parent reducer on every keystroke
  const [text, setText] = useState(opt.content);

  // Sync local text state with prop changes (e.g., when loading existing question data)
  useEffect(() => {
    setText(opt.content);
  }, [opt.content]);

  // Debounce the onChange call to prevent excessive state updates in the parent reducer
  useEffect(() => {
    const timer = setTimeout(() => {
      onChange(text);
    }, 250);

    return () => clearTimeout(timer);
  }, [text]);

  // UI for editing an option, marking it as correct, and deleting it
  return (
    <Group>
      <Radio value={opt.temId} onChange={onCorrect} />

      <TextInput
        style={{ flex: 1 }}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Option text"
      />

      <ActionIcon
        color="red"
        variant="subtle"
        onClick={onDelete}
        title="Delete Option"
        aria-label="Delete Option"
      >
        <IconTrash size={14} />
      </ActionIcon>
    </Group>
  );
}
