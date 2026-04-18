import { useEffect, useState } from "react";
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
} from "@mantine/core";
import Pagination from "../../../components/ui/Pagination";
import { Search, Filter, Plus, ArrowsSort } from "tabler-icons-react";
import QuizTable from "../components/QuizTable";
import { fetchQuizzes, createQuiz } from "../api";
import LoadingState from "../../../components/ui/LoadingState";
import { fetchGroups } from "../../group/api";
import parseLinkHeader from "../../../utils/parseLinkHeader";
import { useNavigate } from "react-router-dom";

export default function QuizList() {
  const [quizzes, setQuizzes] = useState([]);
  // const [modalOpened, setModalOpened] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterGroup, setFilterGroup] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  const [page, setPage] = useState(1);
  const [paginationLinks, setPaginationLinks] = useState({});

  const navigate = useNavigate();

  const initQuizzes = async () => {
    setLoading(true);
    try {
      const params = {
        page: page,
        limit: 10,
        search: search || undefined,
        sort: sortBy,
      };

      const response = await fetchQuizzes(params);
      if (response) {
        setQuizzes(response.data || []);
        const linkHeader = response.linkHeader || "";
        const links = parseLinkHeader(linkHeader);
        setPaginationLinks(links);
      }
    } catch (errors) {
    } finally {
      setLoading(false);
    }
  };

  const handleCreateQuiz = () => {
    navigate("/quiz/create-quiz");
  };

  useEffect(() => {
    initQuizzes();
  }, [page, search, filterGroup, sortBy]);

  return (
    <Container size="lg" py="xl">
      <Stack spacing="md">
        <Group justify="space-between">
          <Title order={2}>Available Quizzes</Title>
          <Button leftSection={<Plus size={18} />} onClick={handleCreateQuiz}>
            Create Quiz
          </Button>
        </Group>

        <Paper withBorder p="md" radius="md">
          <Group wrap="nowrap">
            <TextInput
              placeholder="Search by name..."
              leftSection={<Search size={16} />}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              style={{ flex: 1 }}
            />
            <Select
              placeholder="Sort by"
              leftSection={<ArrowsSort size={16} />}
              value={sortBy}
              onChange={(val) => {
                setSortBy(val);
                setPage(1);
              }}
              data={[
                { value: "-updatedAt", label: "Newest First" },
                { value: "-status", label: "Status" },
                { value: "-name", label: "Name (A-Z)" },
              ]}
              style={{ width: 180 }}
            />
          </Group>
        </Paper>

        <Paper withBorder radius="md">
          <ScrollArea>
            {loading ? (
              <LoadingState py="xl" size="lg" />
            ) : (
              <QuizTable filteredQuizzes={quizzes} />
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
