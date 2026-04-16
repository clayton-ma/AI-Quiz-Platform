import {
  Stack,
  Card,
  Group,
  Title,
  ActionIcon,
  TextInput,
  Radio,
  Button,
} from "@mantine/core";
import { IconTrash, IconPlus } from "@tabler/icons-react";
import React from "react";
import QuestionCard from "./QuestionCard";

export default function EditQuizQuestions({ questions, setQuestions }) {
  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        id: Date.now(),
        content: "",
        options: ["", "", "", ""],
      },
    ]);
  };

  const removeQuestion = (id) => {
    setQuestions(questions.filter((q) => (q.id || q._id) !== id));
  };

  const updateQuestion = (id, field, value) => {
    setQuestions(
      questions.map((q) =>
        (q.id || q._id) === id ? { ...q, [field]: value } : q,
      ),
    );
  };

  //   const updateOption = (questionId,value) => {
  //     setQuestions(
  //       questions.map((q) => {
  //         if ((q.id || q._id) !== questionId) return q;
  //         const newOptions = [...q.options];
  //         newOptions[optionIndex] = value;
  //         return {
  //           ...q,
  //           options: newOptions,
  //           answer: q.answer === q.options[optionIndex] ? value : q.answer,
  //         };
  //       }),
  //     );
  //   };

  return (
    <>
      <Stack gap="md">
        {questions.map((question, index) => (
          <QuestionCard
            key={question.id || question._id}
            question={question}
            index={index}
            removeQuestion={removeQuestion}
            updateQuestion={updateQuestion}
          />
        ))}
      </Stack>

      <Button
        variant="outline"
        leftSection={<IconPlus size={18} />}
        onClick={addQuestion}
        fullWidth
      >
        Add Question
      </Button>
    </>
  );
}
