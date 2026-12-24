import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Alert, Anchor, Button, Container, Group, Stack } from "@mantine/core";
import { IconArrowLeft, IconEdit } from "@tabler/icons-react";
import { fetchQuestion } from "../api";
import QuestionCard from "../components/QuestionCard";
import { paperLabel } from "../labels";
import LoadingState from "../../../components/ui/LoadingState";
import { useAuth } from "../../../app/providers/AuthContext";

/**
 * One past-paper question. `?seed=` makes a version shareable (e.g. a teacher sends the
 * same numbers to a class); "original" shows the numbers printed on the real paper.
 */
export default function QuestionPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const [question, setQuestion] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchQuestion(id).then(setQuestion).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <Container py="lg"><Alert color="red">{error}</Alert></Container>;
  if (!question) return <LoadingState />;

  return (
    <Container size="md" py="lg">
      <Stack>
        <Group justify="space-between">
          <Anchor component={Link} to="/pastpaper"><Group gap={4}><IconArrowLeft size={16} />Past papers</Group></Anchor>
          {user?.role === "admin" && (
            <Button component={Link} to={`/pastpaper/review/${id}`} size="xs" variant="default" leftSection={<IconEdit size={14} />}>
              Review template
            </Button>
          )}
        </Group>
        {question.template ? (
          <QuestionCard question={question} seed={params.get("seed") || undefined}
            onSeedChange={(s) => setParams({ seed: s }, { replace: true })} />
        ) : (
          <Alert title={paperLabel(question)} color="gray">
            This question is not available for practice yet. Its randomised version is still being prepared.
          </Alert>
        )}
      </Stack>
    </Container>
  );
}
