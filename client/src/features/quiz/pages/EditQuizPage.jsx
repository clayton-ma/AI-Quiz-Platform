import React, { useEffect, useState } from "react";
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
  Radio,
} from "@mantine/core";
import { IconTrash, IconPlus, IconDeviceFloppy } from "@tabler/icons-react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchQuizById, updateQuiz } from "../api";
import showNotification from "../../../components/ui/showNotification";
import LoadingState from "../../../components/ui/LoadingState";

export default function EditQuiz() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [quizDetails, setQuizDetails] = useState({
    title: "",
    description: "",
  });
  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    const getQuizData = async () => {
      try {
        const data = await fetchQuizById(quizId);
        setQuizDetails({
          title: data.name || "",
          description: data.description || "",
        });
        setQuestions(
          data.questions || [
            {
              id: Date.now(),
              text: "",
              options: ["", "", "", ""],
              answer: "",
            },
          ],
        );
      } catch (error) {
        showNotification({
          title: "Error",
          message: "Failed to fetch quiz data",
          type: "error",
        });
      } finally {
        setLoading(false);
      }
    };
    getQuizData();
  }, [quizId]);

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        id: Date.now(),
        text: "",
        options: ["", "", "", ""],
        answer: "",
      },
    ]);
  };

  const removeQuestion = (id) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  const updateQuestion = (id, field, value) => {
    setQuestions(
      questions.map((q) => (q.id === id ? { ...q, [field]: value } : q)),
    );
  };

  const updateOption = (questionId, optionIndex, value) => {
    setQuestions(
      questions.map((q) => {
        if (q.id !== questionId) return q;
        const newOptions = [...q.options];
        newOptions[optionIndex] = value;
        return { ...q, options: newOptions };
      }),
    );
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const payload = {
        name: quizDetails.title,
        description: quizDetails.description,
        questions: questions,
      };
      await updateQuiz(quizId, payload);
      showNotification({
        title: "Success",
        message: "Quiz updated successfully",
        type: "success",
      });
    } catch (error) {
      showNotification({
        title: "Update Failed",
        message: error.message || "An error occurred",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <Container size="md" py="xl">
      <Stack gap="xl">
        <Group justify="space-between">
          <Title order={2}>Edit Quiz</Title>
          <Button
            leftSection={<IconDeviceFloppy size={18} />}
            onClick={handleSave}
            loading={loading}
          >
            Save Changes
          </Button>
        </Group>

        <Paper withBorder p="md" radius="md">
          <Stack gap="sm">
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
        <Stack gap="md">
          {questions.map((question, index) => (
            <Card key={question.id} withBorder shadow="sm">
              <Group justify="space-between" mb="xs">
                <Title order={5}>Question {index + 1}</Title>
                <ActionIcon
                  color="red"
                  variant="light"
                  onClick={() => removeQuestion(question.id)}
                  disabled={questions.length === 1}
                >
                  <IconTrash size={16} />
                </ActionIcon>
              </Group>

              <Stack gap="sm">
                <TextInput
                  placeholder="Enter the question text"
                  label="Question"
                  value={question.text}
                  onChange={(e) =>
                    updateQuestion(question.id, "text", e.target.value)
                  }
                />

                <Radio.Group
                  label="Options (Select the correct one)"
                  value={question.answer}
                  onChange={(val) => updateQuestion(question.id, "answer", val)}
                  required
                >
                  <Stack gap="xs" mt="xs">
                    {question.options.map((option, optIndex) => (
                      <Group key={optIndex} gap="sm">
                        <Radio value={option} disabled={!option} />
                        <TextInput
                          placeholder={`Option ${optIndex + 1}`}
                          value={option}
                          onChange={(e) =>
                            updateOption(question.id, optIndex, e.target.value)
                          }
                          style={{ flex: 1 }}
                        />
                      </Group>
                    ))}
                  </Stack>
                </Radio.Group>
              </Stack>
            </Card>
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
      </Stack>
    </Container>
  );
}
