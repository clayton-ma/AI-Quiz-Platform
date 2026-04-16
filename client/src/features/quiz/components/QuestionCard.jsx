import {
  Card,
  Group,
  Title,
  ActionIcon,
  Stack,
  TextInput,
  Radio,
} from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import React from "react";
import OptionCard from "./OptionCard";

export default function QuestionCard({
  question,
  index,
  removeQuestion,
  updateQuestion,
}) {
  const questionId = question.id || question._id;

  const handleQuestionContentChange = (e) => {
    updateQuestion(questionId, "content", e.target.value);
  };
  const handleOptionChange = (optIndex, change) => {
    // console.log(optIndex);
    // console.log(change);
    const newOptions = [...question.options];
    newOptions[optIndex] = change;
    console.log(newOptions);
    updateQuestion(questionId, "options", newOptions);
  };

  return (
    <Card withBorder shadow="sm">
      <Group justify="space-between" mb="xs">
        <Title order={5}>Question {index + 1}</Title>
        <ActionIcon
          color="red"
          variant="light"
          onClick={() => removeQuestion(questionId)}
        >
          <IconTrash size={16} />
        </ActionIcon>
      </Group>

      <Stack gap="sm">
        <TextInput
          placeholder="Enter the question text"
          label="Question"
          value={question.content || ""}
          onChange={(e) =>
            updateQuestion(questionId, "content", e.target.value)
          }
        />

        {/* <Radio.Group
          label="Options (Select the correct one)"
          value={question.answer || ""}
          onChange={(val) => updateQuestion(questionId, "answer", val)}
          name={`question-${questionId}-answer`}
        > */}
        <Stack gap="xs" mt="xs">
          {question.options.map((option, optIndex) => (
            <OptionCard
              optIndex={optIndex}
              key={optIndex}
              option={option}
              handleOptionChange={handleOptionChange}
            />
          ))}
        </Stack>
        {/* </Radio.Group> */}
      </Stack>
    </Card>
  );
}
