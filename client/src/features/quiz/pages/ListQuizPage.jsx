import { useEffect, useState } from "react";
import {
  Container,
  Title,
  TextInput,
  Select,
  Group,
  Paper,
  Stack,
  ScrollArea,
  Button,
} from "@mantine/core";
import Pagination from "../../../components/ui/Pagination";
import { Search, Plus, ArrowsSort } from "tabler-icons-react";
import ListQuizTable from "../components/ListQuizTable";
import { fetchQuizzes } from "../api";
import ShowErrorNotification from "@/components/ui/ShowErrorNotification";
import LoadingState from "../../../components/ui/LoadingState";
import parseLinkHeader from "../../../utils/parseLinkHeader";
import { useNavigate } from "react-router-dom";

/**
 * QuizList component displays a paginated, searchable, and sortable list of quizzes.
 * It allows users to navigate to quiz attempts or the quiz creation page.
 */
export default function QuizList() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("-updatedAt");
  const [page, setPage] = useState(1);
  const [paginationLinks, setPaginationLinks] = useState({});

  const navigate = useNavigate();

  /**
   * Fetches the list of quizzes from the API based on current filters, sorting, and pagination.
   */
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
      ShowErrorNotification(errors);
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch data when filters or pagination change
  useEffect(() => {
    initQuizzes();
  }, [page, search, sortBy]);

  /**
   * Navigates to the quiz creation form.
   */
  const handleCreateQuiz = () => {
    navigate("/quiz/create-quiz");
  };

  return (
    <Container size="lg" py="md">
      <Stack gap="md">
        {/* Page Header */}
        <Group justify="space-between">
          <Title order={2}>Available Quizzes</Title>
          <Button leftSection={<Plus size={18} />} onClick={handleCreateQuiz}>
            Create Quiz
          </Button>
        </Group>

        {/* Search and Sort Filters */}
        <Paper withBorder p="md" radius="md">
          <Group wrap="nowrap">
            <TextInput
              placeholder="Search by quiz name or group name..."
              leftSection={<Search size={16} />}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              flex={1}
              onChangeCapture={() => setPage(1)}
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

        {/* Quiz Data Table */}
        <Paper withBorder radius="md">
          <ScrollArea>
            {loading ? (
              <LoadingState py="xl" size="lg" />
            ) : (
              <ListQuizTable filteredQuizzes={quizzes} />
            )}
          </ScrollArea>
        </Paper>

        {/* Pagination Controls */}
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
