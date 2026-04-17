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
import { Search, Eye } from "tabler-icons-react";
import LoadingState from "../../../components/ui/LoadingState";
import parseLinkHeader from "../../../utils/parseLinkHeader";
import { useNavigate, useParams } from "react-router-dom";
import AttemptTable from "../components/AttemptTable";
import { fetchAttemptsByQuizId } from "../api";
import { use } from "react";
import { fetchQuizById } from "../../quiz/api";
import QuizDetails from "../components/QuizDetails";

export default function ListAttemptPage() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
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
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initAttempts();
  }, [page, search]);

  return (
    <Container size="lg" py="xl">
      <Stack spacing="md">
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
