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
} from "@mantine/core";
import { Search, Edit, Eye, Filter } from "tabler-icons-react";
import { useNavigate } from "react-router-dom";
import QuizTable from "../components/QuizTable";
import { fetchQuizzes } from "../api";
import LoadingState from "../../../components/ui/LoadingState";

export default function QuizList() {
  // Mock user role - in real app, get from Auth context
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const initQuizzes = async () => {
      setLoading(true);
      try {
        const fetchedQuizzes = await fetchQuizzes();
        if (fetchedQuizzes) {
          setQuizzes(fetchedQuizzes);
        }
      } catch (error) {
        console.error("Error fetching quizzes:", error);
      } finally {
        setLoading(false);
      }
    };
    initQuizzes();
  }, []);

  // Mock data
  // const [quizzes, setQuizzes] = useState([
  //   {
  //     id: 1,
  //     name: "General Knowledge",
  //     score: "85%",
  //     lastUpdate: "2023-10-01",
  //     group: "Science",
  //   },
  //   {
  //     id: 2,
  //     name: "React Fundamentals",
  //     score: "92%",
  //     lastUpdate: "2023-10-05",
  //     group: "IT",
  //   },
  //   {
  //     id: 3,
  //     name: "World History",
  //     score: "70%",
  //     lastUpdate: "2023-09-20",
  //     group: "History",
  //   },
  //   {
  //     id: 4,
  //     name: "Advanced JS",
  //     score: "N/A",
  //     lastUpdate: "2023-10-10",
  //     group: "IT",
  //   },
  // ]);

  const [search, setSearch] = useState("");
  const [filterGroup, setFilterGroup] = useState("All");

  const groups = ["All", ...new Set(quizzes.map((q) => q.group))];

  // const filteredQuizzes = quizzes.filter((quiz) => {
  //   const matchesSearch = quiz.name
  //     .toLowerCase()
  //     .includes(search.toLowerCase());
  //   const matchesGroup = filterGroup === "All" || quiz.group === filterGroup;
  //   return matchesSearch && matchesGroup;
  // });

  return (
    <Container size="lg" py="xl">
      <Stack spacing="md">
        <Group justify="space-between">
          <Title order={2}>Available Quizzes</Title>
        </Group>

        <Paper withBorder p="md" radius="md">
          <Group grow wrap="wrap">
            <TextInput
              placeholder="Search by name..."
              leftSection={<Search size={16} />}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
            />
            <Select
              placeholder="Filter by Group"
              leftSection={<Filter size={16} />}
              data={groups}
              value={filterGroup}
              onChange={setFilterGroup}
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
      </Stack>
    </Container>
  );
}
