import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import {
  Alert, Anchor, Badge, Button, Card, Container, FileButton, Grid, Group, Image, JsonInput, List, MultiSelect,
  Paper, ScrollArea, Stack, Tabs, Text, Textarea, ThemeIcon, Title,
} from "@mantine/core";
import {
  IconAlertTriangle, IconArrowLeft, IconArrowRight, IconCheck, IconCircleCheck, IconSparkles, IconUpload, IconX,
} from "@tabler/icons-react";
import { draftWithAI, fetchQuestion, fetchScanUrl, updatePastQuestion, uploadScan } from "../api";
import QuestionCard from "../components/QuestionCard";
import { paperLabel, REVIEW_QUEUE_KEY } from "../labels";
import { checkTemplate } from "../engine/instantiate";
import { topicGroupsFor } from "../topics";
import { useAuth } from "../../../app/providers/AuthContext";
import LoadingState from "../../../components/ui/LoadingState";
import ShowNotification from "../../../components/ui/ShowNotification";
import ShowErrorNotification from "../../../components/ui/ShowErrorNotification";

const STATUS_COLOR = { approved: "blue", draft: "yellow", none: "gray" };
const ICON = {
  ok: <ThemeIcon size={18} radius="xl" color="teal"><IconCheck size={12} /></ThemeIcon>,
  warning: <ThemeIcon size={18} radius="xl" color="yellow"><IconAlertTriangle size={12} /></ThemeIcon>,
  error: <ThemeIcon size={18} radius="xl" color="red"><IconX size={12} /></ThemeIcon>,
};

const pretty = (t) => (t ? JSON.stringify(t, null, 2) : "");

/**
 * Admin review screen: compare the original scan with the AI-drafted template,
 * edit it, test it with random numbers, then approve it for public practice.
 */
export default function ReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [question, setQuestion] = useState(null);
  const [scanUrl, setScanUrl] = useState(null);
  const [json, setJson] = useState("");
  const [savedJson, setSavedJson] = useState("");
  const [topics, setTopics] = useState([]);
  const [notes, setNotes] = useState("");
  const [instructions, setInstructions] = useState("");
  const [aiNotes, setAiNotes] = useState("");
  const [busy, setBusy] = useState(null);
  const [tab, setTab] = useState("preview");

  const queue = useMemo(() => JSON.parse(sessionStorage.getItem(REVIEW_QUEUE_KEY) || "[]"), []);
  const pos = queue.indexOf(id);

  useEffect(() => {
    if (user?.role !== "admin") return;
    let url;
    setQuestion(null);
    setScanUrl(null);
    setAiNotes("");
    fetchQuestion(id)
      .then((q) => {
        setQuestion(q);
        setJson(pretty(q.template));
        setSavedJson(pretty(q.template));
        setTopics(q.topics || []);
        setNotes(q.reviewNotes || "");
        if (q.hasImage) fetchScanUrl(id).then((u) => setScanUrl((url = u)));
      })
      .catch(ShowErrorNotification);
    return () => url && URL.revokeObjectURL(url);
  }, [id, user]);

  const parsed = useMemo(() => {
    if (!json.trim()) return { template: null, error: null };
    try {
      return { template: JSON.parse(json), error: null };
    } catch (e) {
      return { template: null, error: e.message };
    }
  }, [json]);

  const report = useMemo(() => {
    if (!parsed.template || !question) return null;
    try {
      return checkTemplate(parsed.template, question);
    } catch (e) {
      return { ok: false, messages: [{ level: "error", text: e.message }] };
    }
  }, [parsed.template, question]);

  if (loading) return <LoadingState />;
  if (user?.role !== "admin") return <Navigate to="/pastpaper" replace />;
  if (!question) return <LoadingState />;

  const dirty = json !== savedJson || notes !== (question.reviewNotes || "") || topics.join() !== (question.topics || []).join();

  const save = async (templateStatus) => {
    setBusy(templateStatus ? `status-${templateStatus}` : "save");
    try {
      const body = { topics, reviewNotes: notes };
      if (json !== savedJson) {
        body.template = parsed.template;
        body.templateSource = aiNotes ? "ai+review" : "manual";
      }
      if (templateStatus) body.templateStatus = templateStatus;
      const q = await updatePastQuestion(id, body);
      setQuestion(q);
      setSavedJson(pretty(q.template));
      setJson(pretty(q.template));
      ShowNotification({ title: "Saved", message: `Status: ${q.templateStatus}`, type: "success" });
      return true;
    } catch (e) {
      ShowErrorNotification(e);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const draft = async (improve) => {
    setBusy(improve ? "improve" : "draft");
    try {
      const d = await draftWithAI(id, improve ? { instructions, current: parsed.template } : { instructions });
      setJson(pretty(d.template));
      setAiNotes(d.notes || "(no notes)");
      if (!topics.length && d.topics?.length) setTopics(d.topics.filter((t) => topicGroupsFor(question.subject).some((g) => g.topics.some((x) => x.code === t))));
      setTab("preview");
    } catch (e) {
      ShowErrorNotification(e);
    } finally {
      setBusy(null);
    }
  };

  const upload = async (file) => {
    if (!file) return;
    setBusy("upload");
    try {
      await uploadScan(id, file);
      setQuestion({ ...question, hasImage: true });
      setScanUrl(await fetchScanUrl(id));
    } catch (e) {
      ShowErrorNotification(e);
    } finally {
      setBusy(null);
    }
  };

  const go = async (delta) => {
    if (dirty && !(await save())) return;
    navigate(`/pastpaper/review/${queue[pos + delta]}`);
  };

  return (
    <Container fluid py="md" px="lg">
      <Stack gap="sm">
        <Group justify="space-between">
          <Group>
            <Anchor component={Link} to="/pastpaper"><Group gap={4}><IconArrowLeft size={16} />Past papers</Group></Anchor>
            <Title order={4}>{paperLabel(question)}</Title>
            <Badge color={STATUS_COLOR[question.templateStatus]}>{question.templateStatus}</Badge>
            {question.answer && <Badge variant="outline">Key: {question.answer}</Badge>}
            {question.marks ? <Badge variant="outline" color="gray">{question.marks} marks</Badge> : null}
            {dirty && <Badge color="orange" variant="light">unsaved</Badge>}
          </Group>
          {pos >= 0 && (
            <Group gap="xs">
              <Text size="sm" c="dimmed">{pos + 1} / {queue.length}</Text>
              <Button size="xs" variant="default" disabled={pos <= 0} onClick={() => go(-1)} leftSection={<IconArrowLeft size={14} />}>Prev</Button>
              <Button size="xs" variant="default" disabled={pos >= queue.length - 1} onClick={() => go(1)} rightSection={<IconArrowRight size={14} />}>Next</Button>
            </Group>
          )}
        </Group>

        <Grid gutter="md">
          {/* -------- LEFT: original scan + AI -------- */}
          <Grid.Col span={{ base: 12, md: 5 }}>
            <Stack gap="sm">
              <Card withBorder padding="sm">
                <Group justify="space-between" mb="xs">
                  <Text fw={600} size="sm">Original scan (admins only)</Text>
                  <FileButton onChange={upload} accept="image/png,image/jpeg,image/webp">
                    {(props) => (
                      <Button {...props} size="compact-xs" variant="default" loading={busy === "upload"} leftSection={<IconUpload size={12} />}>
                        {question.hasImage ? "Replace" : "Upload"}
                      </Button>
                    )}
                  </FileButton>
                </Group>
                {scanUrl ? (
                  <ScrollArea.Autosize mah={520}><Image src={scanUrl} alt="Original question scan" /></ScrollArea.Autosize>
                ) : (
                  <Alert color="gray">No scan yet. Upload a crop of this question (e.g. a screenshot from the paper PDF).</Alert>
                )}
                {question.parts?.length > 0 && (
                  <Text size="xs" c="dimmed" mt="xs">
                    Parts: {question.parts.map((p) => `${p.label}${p.marks ? ` (${p.marks})` : ""}`).join(", ")}
                  </Text>
                )}
              </Card>

              <Card withBorder padding="sm">
                <Text fw={600} size="sm" mb="xs">AI draft</Text>
                <Textarea autosize minRows={2} maxRows={6} size="xs" value={instructions}
                  onChange={(e) => setInstructions(e.currentTarget.value)}
                  placeholder="Optional instructions, e.g. “keep the radius an integer”, “distractor C should forget to halve”, “add a figure”…" />
                <Group mt="xs" gap="xs">
                  <Button size="xs" leftSection={<IconSparkles size={14} />} loading={busy === "draft"}
                    disabled={!question.hasImage || !!busy} onClick={() => draft(false)}>
                    {parsed.template ? "Redraft from scan" : "Draft from scan"}
                  </Button>
                  <Button size="xs" variant="light" loading={busy === "improve"}
                    disabled={!question.hasImage || !parsed.template || !instructions.trim() || !!busy} onClick={() => draft(true)}>
                    Improve current
                  </Button>
                </Group>
                {aiNotes && <Alert mt="xs" color="violet" title="AI notes" p="xs"><Text size="xs">{aiNotes}</Text></Alert>}
              </Card>

              <Card withBorder padding="sm">
                <MultiSelect label="Topics" size="xs" searchable value={topics} onChange={setTopics}
                  data={topicGroupsFor(question?.subject).map((g) => ({ group: g.strand, items: g.topics.map((t) => ({ value: t.code, label: `${t.code} · ${t.name}` })) }))} />
                <Textarea label="Review notes" size="xs" mt="xs" autosize minRows={2} value={notes}
                  onChange={(e) => setNotes(e.currentTarget.value)} />
              </Card>
            </Stack>
          </Grid.Col>

          {/* -------- RIGHT: template -------- */}
          <Grid.Col span={{ base: 12, md: 7 }}>
            <Stack gap="sm">
              {report && (
                <Paper withBorder p="xs" radius="sm">
                  <List spacing={4} size="sm" center>
                    {report.messages.map((m, i) => <List.Item key={i} icon={ICON[m.level]}>{m.text}</List.Item>)}
                  </List>
                </Paper>
              )}
              <Tabs value={tab} onChange={setTab}>
                <Tabs.List>
                  <Tabs.Tab value="preview">Preview</Tabs.Tab>
                  <Tabs.Tab value="json">Template JSON</Tabs.Tab>
                </Tabs.List>
                <Tabs.Panel value="preview" pt="sm">
                  {parsed.error ? (
                    <Alert color="red" title="Invalid JSON">{parsed.error}</Alert>
                  ) : parsed.template ? (
                    <QuestionCard key={json} question={{ ...question, topics }} template={parsed.template} seed="original" showSource={false} />
                  ) : (
                    <Alert color="gray">No template yet. Draft one from the scan, or write JSON in the other tab
                      (format: <code>server/src/data/templateSpec.md</code>).</Alert>
                  )}
                </Tabs.Panel>
                <Tabs.Panel value="json" pt="sm">
                  <JsonInput value={json} onChange={setJson} autosize minRows={20} maxRows={40} validationError="Invalid JSON"
                    styles={{ input: { fontFamily: "monospace", fontSize: 12 } }} />
                </Tabs.Panel>
              </Tabs>

              <Group>
                <Button variant="default" loading={busy === "save"} disabled={!dirty || !!parsed.error} onClick={() => save()}>
                  Save draft
                </Button>
                <Button color="blue" leftSection={<IconCircleCheck size={16} />} loading={busy === "status-approved"}
                  disabled={!parsed.template || !report?.ok || !!busy}
                  onClick={async () => (await save("approved")) && pos >= 0 && pos < queue.length - 1 && navigate(`/pastpaper/review/${queue[pos + 1]}`)}>
                  Approve{pos >= 0 && pos < queue.length - 1 ? " & next" : ""}
                </Button>
                {question.templateStatus === "approved" && (
                  <Button variant="light" color="yellow" loading={busy === "status-draft"} onClick={() => save("draft")}>
                    Unpublish
                  </Button>
                )}
                {!report?.ok && parsed.template && <Text size="xs" c="red">Fix the errors above before approving.</Text>}
              </Group>
            </Stack>
          </Grid.Col>
        </Grid>
      </Stack>
    </Container>
  );
}
