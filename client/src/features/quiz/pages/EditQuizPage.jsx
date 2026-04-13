import React, { useState } from "react";
import {
  TextInput,
  Textarea,
  Button,
  Group,
  ActionIcon,
  Stack,
  Title,
  Card,
  Divider,
  Paper,
  Container,
} from "@mantine/core";
import { Trash, Plus, DeviceFloppy } from "tabler-icons-react";

export default function EditQuiz() {
  const [quizDetails, setQuizDetails] = useState({
    title: "",
    description: "",
  });
  const [questions, setQuestions] = useState([{ id: 1, text: "", answer: "" }]);

  const addQuestion = () => {
    setQuestions([...questions, { id: Date.now(), text: "", answer: "" }]);
  };

  const removeQuestion = (id) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  const updateQuestion = (id, field, value) => {
    setQuestions(
      questions.map((q) => (q.id === id ? { ...q, [field]: value } : q)),
    );
  };

  const handleSave = () => {
    console.log("Saving Quiz:", { ...quizDetails, questions });
    // Add API call logic here
  };

  return (
    <Container size="md" py="xl">
      <Stack spacing="xl">
        <Group position="apart">
          <Title order={2}>Edit Quiz</Title>
          <Button leftSection={<DeviceFloppy size={18} />} onClick={handleSave}>
            Save Quiz
          </Button>
        </Group>

        {/* Quiz Details Section */}
        <Paper withBorder p="md" radius="md">
          <Stack spacing="sm">
            <Title order={4}>Quiz Details</Title>
            <TextInput
              label="Quiz Title"
              placeholder="Enter quiz title"
              value={quizDetails.title}
              onChange={(e) =>
                setQuizDetails({ ...quizDetails, title: e.target.value })
              }
              required
            />
            <Textarea
              label="Description"
              placeholder="Enter quiz description"
              value={quizDetails.description}
              onChange={(e) =>
                setQuizDetails({ ...quizDetails, description: e.target.value })
              }
              minRows={2}
            />
          </Stack>
        </Paper>

        <Divider label="Questions" labelPosition="center" />

        {/* Questions List */}
        <Stack spacing="md">
          {questions.map((question, index) => (
            <Card key={question.id} withBorder shadow="sm">
              <Group position="apart" mb="xs">
                <Title order={5}>Question {index + 1}</Title>
                <ActionIcon
                  color="red"
                  variant="light"
                  onClick={() => removeQuestion(question.id)}
                  disabled={questions.length === 1}
                >
                  <Trash size={16} />
                </ActionIcon>
              </Group>

              <Stack spacing="sm">
                <TextInput
                  placeholder="Enter the question text"
                  label="Question"
                  value={question.text}
                  onChange={(e) =>
                    updateQuestion(question.id, "text", e.target.value)
                  }
                />
                <TextInput
                  placeholder="Enter the correct answer"
                  label="Correct Answer"
                  value={question.answer}
                  onChange={(e) =>
                    updateQuestion(question.id, "answer", e.target.value)
                  }
                />
              </Stack>
            </Card>
          ))}
        </Stack>

        <Button
          variant="outline"
          leftSection={<Plus size={18} />}
          onClick={addQuestion}
          fullWidth
        >
          Add Question
        </Button>
      </Stack>
    </Container>
  );
}
