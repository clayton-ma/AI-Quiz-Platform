import React, { useEffect, useState } from "react";
import {
  Container,
  Table,
  Title,
  TextInput,
  Select,
  Group,
  Badge,
  ActionIcon,
  Paper,
  Text,
  Stack,
  ScrollArea,
  Button,
  useMantineTheme,
  Divider,
} from "@mantine/core";
import Pagination from "../../../components/ui/Pagination";
import { Search, Eye, ArrowLeft, PlayerPlay } from "tabler-icons-react";
import LoadingState from "../../../components/ui/LoadingState";
import parseLinkHeader from "../../../utils/parseLinkHeader";
import { useNavigate, useParams } from "react-router-dom";
import AttemptTable from "../components/AttemptTable";
import { fetchAttemptsByQuizId, createAttempt } from "../api";
import { use } from "react";
import { fetchQuizById } from "../../quiz/api";
import QuizDetails from "../components/QuizDetails";
import ShowNotification from "../../../components/ui/ShowNotification";

export default function ListAttemptPage() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [quiz, setQuiz] = useState(null);

  const [page, setPage] = useState(1);
  const [paginationLinks, setPaginationLinks] = useState({});

  const quizId = useParams().quizId;

  const navigate = useNavigate();

  const initAttempts = async () => {
    setLoading(true);
    try {
      const params = {
        page: page,
        limit: 10,
        search: search || undefined,
      };

      const response = await fetchAttemptsByQuizId(quizId, params);
      if (response) {
        setAttempts(response.attempts || []);
        const quiz = await fetchQuizById(quizId);
        setQuiz(quiz);

        const linkHeader = response.headers?.link || "";
        const links = parseLinkHeader(linkHeader);
        setPaginationLinks(links);
      }
    } catch (errors) {
    } finally {
      setLoading(false);
    }
  };

  const handleStartNewAttempt = async () => {
    setActionLoading(true);
    try {
      const newAttempt = await createAttempt(quizId);
      navigate(`/attempt/take/${quizId}/${newAttempt._id}`);
    } catch (error) {
      ShowNotification({
        title: "Error",
        message: error.message || "Failed to start new attempt",
        type: "error",
      });
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    initAttempts();
  }, [page, search]);

  return (
    <Container size="lg" py="xl">
      <Stack spacing="md">
        <Group justify="space-between">
          <Button
            variant="subtle"
            leftSection={<ArrowLeft size={16} />}
            onClick={() => navigate("/quiz")}
          >
            Back to Quizzes
          </Button>
          <Button
            color="blue"
            leftSection={<PlayerPlay size={16} />}
            onClick={handleStartNewAttempt}
            loading={actionLoading}
            disabled={loading}
          >
            Start New Attempt
          </Button>
        </Group>

        <Stack gap={4}>
          <QuizDetails quiz={quiz} />
        </Stack>
        <Divider label="All attempts for this quiz" labelPosition="center" />

        <Paper withBorder radius="md">
          <ScrollArea>
            {loading ? (
              <LoadingState py="xl" size="lg" />
            ) : (
              <AttemptTable attempts={attempts} />
            )}
          </ScrollArea>
        </Paper>

        <Group justify="center" mt="md">
          <Pagination
            paginationLinks={paginationLinks}
            page={page}
            setPage={setPage}
          />
        </Group>
      </Stack>
    </Container>
  );
}
