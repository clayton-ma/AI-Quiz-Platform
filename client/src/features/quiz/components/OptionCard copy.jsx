import { Checkbox, Group, TextInput } from "@mantine/core";
import React, { useState, useEffect, useCallback } from "react";

function EditOptionCard1({ optIndex, option, handleOptionChange }) {
  const safeOption = option || { content: "", is_correct: false };

  // ✅ local state (for smooth typing)
  const [localOption, setLocalOption] = useState(safeOption);

  // ✅ sync when parent changes (important)
  useEffect(() => {
    setLocalOption(safeOption);
  }, [safeOption.content, safeOption.is_correct]);

  // ✅ commit ONLY when needed (blur is best)
  const commitChange = useCallback(() => {
    handleOptionChange(optIndex, localOption);
  }, [handleOptionChange, optIndex, localOption]);

  const handleContentChange = (e) => {
    setLocalOption((prev) => ({
      ...prev,
      content: e.target.value,
    }));
  };

  const handleCheckedChange = (e) => {
    setLocalOption((prev) => ({
      ...prev,
      is_correct: e.target.checked,
    }));
  };

  return (
    <Group wrap="nowrap" gap="sm">
      <Checkbox
        checked={!!localOption.is_correct}
        onChange={handleCheckedChange}
        onBlur={commitChange}
        disabled={!localOption.content}
      />

      <TextInput
        placeholder={`Option ${optIndex + 1}`}
        value={localOption.content}
        onChange={handleContentChange}
        onBlur={commitChange}
        style={{ flex: 1 }}
      />
    </Group>
  );
}

export default React.memo(EditOptionCard);
