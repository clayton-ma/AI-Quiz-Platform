import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Container, Stack } from "@mantine/core";
import { fetchAttemptById, updateAttempt } from "../api";
import { fetchQuizById } from "../../quiz/api";
import AttemptDetails from "../components/AttemptDetails";
import AttemptQuestionList from "../components/AttemptQuestionList";
import LoadingState from "../../../components/ui/LoadingState";
import ShowNotification from "../../../components/ui/ShowNotification";

export default function TakeAttemptPage() {
  const { quizId, attemptId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [quizData, attemptData] = await Promise.all([
          fetchQuizById(quizId),
          fetchAttemptById(attemptId),
        ]);
        setQuiz(quizData);
        setAttempt(attemptData);

        // Initialize answers from attempt data
        const initialAnswers = {};
        attemptData.answers?.forEach((ans) => {
          initialAnswers[ans.question_id] = ans.selected_option_id;
        });
        setAnswers(initialAnswers);
      } catch (errors) {
        ShowNotification({
          title: "Error",
          message: "Failed to load attempt data",
          type: "error",
        });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [quizId, attemptId]);

  const handleAnswerChange = (questionId, optionId) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const formatAnswers = () =>
    Object.entries(answers).map(([question_id, selected_option_id]) => ({
      question_id,
      selected_option_id,
    }));

  const handleSave = async () => {
    setActionLoading(true);
    try {
      await updateAttempt(attemptId, {
        action: "save",
        answers: formatAnswers(),
      });
      ShowNotification({
        title: "Success",
        message: "Progress saved",
        type: "success",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmit = async () => {
    setActionLoading(true);
    try {
      await updateAttempt(attemptId, {
        action: "submit",
        answers: formatAnswers(),
      });
      navigate(`/attempt/view-attempt/${attemptId}`);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <Container size="md" py="xl">
      <Stack gap="lg">
        <AttemptDetails
          quiz={quiz}
          attempt={attempt}
          onSave={handleSave}
          onSubmit={handleSubmit}
          loading={actionLoading}
        />
        <AttemptQuestionList
          questions={quiz?.questions}
          answers={answers}
          onAnswerChange={handleAnswerChange}
          disabled={actionLoading}
        />
      </Stack>
    </Container>
  );
}
