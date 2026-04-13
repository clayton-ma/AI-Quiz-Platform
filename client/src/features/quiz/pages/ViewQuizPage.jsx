import { useState } from "react";
import {
  Container,
  Stack,
  Title,
  Text,
  Paper,
  Radio,
  Group,
  Button,
  Progress,
  Pagination,
} from "@mantine/core";
import { Check, RotateClockwise } from "tabler-icons-react";
import { useParams } from "react-router";

export default function ViewQuiz() {
  const quizId = useParams(quizId);
  // Mock data - in a real app, this would be fetched via API based on an ID
  const quizData = {
    title: "General Knowledge Quiz",
    description: "Test your basic knowledge across various topics.",
    questions: [
      {
        id: 1,
        text: "What is the capital of France?",
        options: ["London", "Berlin", "Paris", "Madrid"],
        answer: "Paris",
      },
      {
        id: 2,
        text: "Which planet is known as the Red Planet?",
        options: ["Venus", "Mars", "Jupiter", "Saturn"],
        answer: "Mars",
      },
      {
        id: 3,
        text: "What is the largest ocean on Earth?",
        options: ["Atlantic", "Indian", "Arctic", "Pacific"],
        answer: "Pacific",
      },
    ],
  };

  const [activePage, setActivePage] = useState(1);
  const [answers, setAnswers] = useState({});
  const [isFinished, setIsFinished] = useState(false);
  const itemsPerPage = 10;

  const totalPages = Math.ceil(quizData.questions.length / itemsPerPage);
  const startIndex = (activePage - 1) * itemsPerPage;
  const currentQuestions = quizData.questions.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  const isLastPage = activePage === totalPages;

  const handleFinish = () => {
    setIsFinished(true);
  };

  const resetQuiz = () => {
    setActivePage(1);
    setAnswers({});
    setIsFinished(false);
  };

  if (isFinished) {
    const score = quizData.questions.reduce((acc, q) => {
      return answers[q.id] === q.answer ? acc + 1 : acc;
    }, 0);

    return (
      <Container size="sm" py="xl">
        <Paper withBorder p="xl" radius="md" shadow="md">
          <Stack align="center" spacing="lg">
            <Title order={2}>Quiz Completed!</Title>
            <Text size="xl">
              Your score: <b>{score}</b> out of{" "}
              <b>{quizData.questions.length}</b>
            </Text>
            <Progress
              value={(score / quizData.questions.length) * 100}
              size="xl"
              color={score === quizData.questions.length ? "green" : "blue"}
              w="100%"
            />
            <Button
              leftSection={<RotateClockwise size={18} />}
              onClick={resetQuiz}
              variant="light"
            >
              Try Again
            </Button>
          </Stack>
        </Paper>
      </Container>
    );
  }

  return (
    <Container size="sm" py="xl">
      <Stack spacing="xl">
        <div>
          <Title order={2}>{quizData.title}</Title>
          <Text color="dimmed">{quizData.description}</Text>
        </div>

        <Paper withBorder p="xl" radius="md">
          <Stack spacing="xl">
            {currentQuestions.map((question, index) => (
              <Stack key={question.id} spacing="sm">
                <Title order={4}>
                  {startIndex + index + 1}. {question.text}
                </Title>

                <Radio.Group
                  value={answers[question.id] || ""}
                  onChange={(val) =>
                    setAnswers({ ...answers, [question.id]: val })
                  }
                >
                  <Stack spacing="xs">
                    {question.options.map((option) => (
                      <Radio key={option} value={option} label={option} />
                    ))}
                  </Stack>
                </Radio.Group>
              </Stack>
            ))}

            <Group position="center" mt="xl">
              <Pagination
                total={totalPages}
                value={activePage}
                onChange={setActivePage}
              />
            </Group>

            <Group position="right">
              <Button
                leftSection={isLastPage ? <Check size={18} /> : null}
                onClick={
                  isLastPage
                    ? handleFinish
                    : () => setActivePage(activePage + 1)
                }
                variant={isLastPage ? "filled" : "light"}
              >
                {isLastPage ? "Finish Quiz" : "Next"}
              </Button>
            </Group>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
