import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Alert, Anchor, Badge, Button, Card, Container, Group, Progress, RingProgress, Stack, Table, Text, Title,
} from "@mantine/core";
import { IconArrowLeft, IconArrowRight, IconRefresh } from "@tabler/icons-react";
import { fetchPractice } from "../api";
import QuestionCard from "../components/QuestionCard";
import { paperLabel, SUBJECT_LABEL, typeLabel } from "../labels";
import { topicName } from "../topics";
import LoadingState from "../../../components/ui/LoadingState";
import { useAuth } from "../../../app/providers/AuthContext";

const HISTORY_KEY = "pastpaper-history";

/** Keeps a small local history of results per topic (no login needed). */
function saveHistory(question, result) {
  try {
    const h = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    h.push({ id: question._id, topics: question.topics, type: question.type, ...result, at: Date.now() });
    localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(-500)));
  } catch {
    /* storage full or disabled */
  }
}

/**
 * Practice session: a random set of practice-ready questions matching the query
 * (?subject=, ?topic=, ?paper=, ?type=, ?exam=, ?count=), each with freshly randomised numbers.
 */
export default function PracticePage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [set, setSet] = useState(null);
  const [error, setError] = useState(null);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState({});
  const [round, setRound] = useState(0);

  const query = params.toString();
  const filters = useMemo(() => Object.fromEntries(new URLSearchParams(query).entries()), [query]);
  const isAdmin = user?.role === "admin";
  const title = filters.topic
    ? filters.topic.split(",").map(topicName).join(", ")
    : filters.paper
      ? `${filters.exam === "CE" ? "HKCEE" : "HKDSE"} ${filters.paper}${{ PHY: " Physics", M1: " M1" }[filters.subject] || ""}`
      : `Mixed ${SUBJECT_LABEL[filters.subject] || "Maths"} practice`;

  useEffect(() => {
    let alive = true;
    fetchPractice({ count: 10, ...filters, drafts: isAdmin ? "1" : undefined })
      .then((qs) => {
        if (!alive) return;
        setSet(filters.paper ? [...qs].sort((a, b) => a.paperNo - b.paperNo || String(a.section).localeCompare(String(b.section)) || a.qno - b.qno) : qs);
        setIndex(0);
        setResults({});
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [filters, isAdmin, round]);

  const newSet = () => {
    setSet(null);
    setRound((r) => r + 1);
  };

  if (error) return <Container py="lg"><Alert color="red">{error}</Alert></Container>;
  if (!set) return <LoadingState />;

  const back = <Anchor component={Link} to="/pastpaper"><Group gap={4}><IconArrowLeft size={16} />Past papers</Group></Anchor>;

  if (!set.length)
    return (
      <Container py="lg"><Stack>{back}
        <Alert color="gray" title="Nothing to practise yet">No questions for this selection have been prepared for practice yet.</Alert>
      </Stack></Container>
    );

  const done = index >= set.length;
  const score = Object.values(results).reduce((s, r) => s + r.score, 0);
  const max = Object.values(results).reduce((s, r) => s + r.max, 0);

  const record = (q) => (result) => {
    if (results[q._id]) return;
    setResults((r) => ({ ...r, [q._id]: result }));
    saveHistory(q, result);
  };

  return (
    <Container size="md" py="lg">
      <Stack>
        {back}
        <Group justify="space-between">
          <Title order={3}>{title}</Title>
          <Badge size="lg" variant="light">Score {score} / {max}</Badge>
        </Group>
        <Progress value={(Math.min(index, set.length) / set.length) * 100} />

        {!done ? (
          <>
            <Text size="sm" c="dimmed">Question {index + 1} of {set.length}</Text>
            <QuestionCard key={`${set[index]._id}-${round}`} question={set[index]} onResult={record(set[index])} />
            <Group justify="space-between">
              <Button variant="default" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</Button>
              <Button rightSection={<IconArrowRight size={16} />} onClick={() => setIndex(index + 1)}>
                {index === set.length - 1 ? "Finish" : results[set[index]._id] ? "Next" : "Skip"}
              </Button>
            </Group>
          </>
        ) : (
          <Card withBorder padding="lg">
            <Group>
              <RingProgress size={110} thickness={10} roundCaps
                sections={[{ value: max ? (score / max) * 100 : 0, color: "teal" }]}
                label={<Text ta="center" fw={700}>{max ? Math.round((score / max) * 100) : 0}%</Text>} />
              <div>
                <Title order={4}>Session complete</Title>
                <Text c="dimmed">{score} / {max} marks · {Object.keys(results).length} of {set.length} questions attempted</Text>
              </div>
            </Group>
            <Table mt="md" striped>
              <Table.Tbody>
                {set.map((q, i) => (
                  <Table.Tr key={q._id}>
                    <Table.Td>{i + 1}</Table.Td>
                    <Table.Td>{paperLabel(q)}</Table.Td>
                    <Table.Td>{typeLabel(q)}</Table.Td>
                    <Table.Td>{results[q._id] ? `${results[q._id].score} / ${results[q._id].max}` : "skipped"}</Table.Td>
                    <Table.Td><Anchor size="sm" onClick={() => setIndex(i)}>review</Anchor></Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
            <Group mt="md">
              <Button leftSection={<IconRefresh size={16} />} onClick={newSet}>New set</Button>
            </Group>
          </Card>
        )}
      </Stack>
    </Container>
  );
}
