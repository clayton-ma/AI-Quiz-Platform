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
import { Search, Edit, Eye, Filter, Plus } from "tabler-icons-react";
import QuizTable from "../components/QuizTable";
import { fetchQuizzes, createQuiz } from "../api";
import LoadingState from "../../../components/ui/LoadingState";
import CreateQuizModal from "../components/CreateQuizModal";
import { fetchGroups } from "../../group/api";

export default function QuizList() {
  const [quizzes, setQuizzes] = useState([]);
  const [groupsData, setGroupsData] = useState([]);
  const [modalOpened, setModalOpened] = useState(false);
  const [loading, setLoading] = useState(true);

  const initQuizzes = async () => {
    setLoading(true);
    try {
      const fetchedQuizzes = await fetchQuizzes();
      if (fetchedQuizzes) {
        setQuizzes(fetchedQuizzes);
      }
      const fetchedGroups = await fetchGroups();
      if (fetchedGroups) {
        setGroupsData(
          fetchedGroups.map((g) => ({
            value: g._id,
            name: g.name,
            role: g.role,
          })),
        );
      }
    } catch (error) {
      console.error("Error fetching quizzes:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initQuizzes();
  }, []);

  const [search, setSearch] = useState("");
  const [filterGroup, setFilterGroup] = useState("All");

  const groups = ["All", ...new Set(groupsData.map((g) => g.name))];

  const filteredQuizzes = quizzes.filter((quiz) => {
    const matchesSearch = quiz.name
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesGroup =
      filterGroup === "All" || quiz.groupName === filterGroup;
    return matchesSearch && matchesGroup;
  });

  return (
    <Container size="lg" py="xl">
      <CreateQuizModal
        opened={modalOpened}
        onClose={() => setModalOpened(false)}
        groupsData={groupsData}
      />
      <Stack spacing="md">
        <Group justify="space-between">
          <Title order={2}>Available Quizzes</Title>
          <Button
            leftSection={<Plus size={18} />}
            onClick={() => setModalOpened(true)}
          >
            Create Quiz
          </Button>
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
              <QuizTable filteredQuizzes={filteredQuizzes} />
            )}
          </ScrollArea>
        </Paper>
      </Stack>
    </Container>
  );
}
