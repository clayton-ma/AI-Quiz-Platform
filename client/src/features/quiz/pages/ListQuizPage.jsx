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

export default function QuizList() {
  // Mock user role - in real app, get from Auth context
  const [quizzes, setQuizzes] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const initQuizzes = async () => {
      try {
        const fetchedQuizzes = await fetchQuizzes();
        if (fetchedQuizzes) {
          setQuizzes(fetchedQuizzes);
        }
      } catch (error) {
        console.error("Error fetching quizzes:", error);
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

  // const groups = ["All", ...new Set(quizzes.map((q) => q.group))];

  // const filteredQuizzes = quizzes.filter((quiz) => {
  //   const matchesSearch = quiz.name
  //     .toLowerCase()
  //     .includes(search.toLowerCase());
  //   const matchesGroup = filterGroup === "All" || quiz.group === filterGroup;
  //   return matchesSearch && matchesGroup;
  // });

  // const rows = filteredQuizzes.map((quiz) => (
  //   <Table.Tr key={quiz.id}>
  //     <Table.Td>
  //       <Text fw={500}>{quiz.name}</Text>
  //     </Table.Td>
  //     <Table.Td>
  //       <Badge color={quiz.score === "N/A" ? "gray" : "blue"} variant="light">
  //         {quiz.score}
  //       </Badge>
  //     </Table.Td>
  //     <Table.Td>{quiz.group}</Table.Td>
  //     <Table.Td>{quiz.lastUpdate}</Table.Td>
  //     <Table.Td>
  //       <Group gap="xs">
  //         <ActionIcon
  //           variant="subtle"
  //           color="blue"
  //           onClick={() => navigate("/quiz/view-quiz")}
  //           title="View Quiz"
  //         >
  //           <Eye size={18} />
  //         </ActionIcon>

  //         {userRole === "admin" && (
  //           <ActionIcon
  //             variant="subtle"
  //             color="orange"
  //             onClick={() => navigate("/quiz/edit-quiz")}
  //             title="Edit Quiz"
  //           >
  //             <Edit size={18} />
  //           </ActionIcon>
  //         )}
  //       </Group>
  //     </Table.Td>
  //   </Table.Tr>
  // ));

  return (
    <Container size="lg" py="xl">
      <Stack spacing="md">
        <Group justify="space-between">
          <Title order={2}>Available Quizzes</Title>
        </Group>

        {/* <Paper withBorder p="md" radius="md">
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
        </Paper> */}

        <Paper withBorder radius="md">
          <ScrollArea>
            <QuizTable filteredQuizzes={quizzes} />
            {/* <Table verticalSpacing="sm" highlightOnHover minWidth={600}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Quiz Name</Table.Th>
                  <Table.Th>Your Score</Table.Th>
                  <Table.Th>Group</Table.Th>
                  <Table.Th>Last Updated</Table.Th>
                  <Table.Th>Actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {rows.length > 0 ? (
                  rows
                ) : (
                  <Table.Tr style={{ textAlign: "center" }}>
                    <Table.Td colSpan={5}>
                      <Text ta="center" c="dimmed" py="xl">
                        No quizzes found matching your criteria.
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                )}
              </Table.Tbody>
            </Table> */}
          </ScrollArea>
        </Paper>
      </Stack>
    </Container>
  );
}
