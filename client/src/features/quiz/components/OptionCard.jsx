import { Checkbox, Group, Radio, TextInput } from "@mantine/core";
import { useState, useEffect } from "react";

export default function OptionCard({
  optIndex,
  option: opt,
  handleOptionChange,
}) {
  const [option, setOption] = useState(
    opt || { content: "", is_correct: false },
  );

  useEffect(() => {
    setOption(opt || { content: "", is_correct: false });
  }, [opt]);

  const handleContentChange = (e) => {
    const updatedOption = { ...option, content: e.target.value };
    setOption(updatedOption);
    handleOptionChange(optIndex, updatedOption);
  };

  const handleRadioChange = (e) => {
    const updatedOption = { ...option, is_correct: e.target.checked };
    setOption(updatedOption);
    handleOptionChange(optIndex, updatedOption);
  };

  return (
    <Group wrap="nowrap" gap="sm">
      <Checkbox
        checked={!!option.is_correct}
        onChange={handleRadioChange}
        disabled={!option.content}
      />
      <TextInput
        placeholder={`Option ${optIndex + 1}`}
        value={option.content || ""}
        onChange={handleContentChange}
        style={{ flex: 1 }}
      />
    </Group>
  );
}
