import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Accordion, Badge, Button, Card, Chip, Container, Group, MultiSelect, Paper, SegmentedControl, Select,
  SimpleGrid, Stack, Switch, Text, Title, UnstyledButton,
} from "@mantine/core";
import { IconPlayerPlay } from "@tabler/icons-react";
import { fetchQuestions } from "../api";
import { topicGroupsFor } from "../topics";
import {
  categoryLabel, categoriesToTypes, categoryOf, m1Group, paperTitle, physicsGroup, qnoLabel, REVIEW_QUEUE_KEY, SUBJECT_LABEL, typeLabel,
} from "../labels";
import { useAuth } from "../../../app/providers/AuthContext";
import LoadingState from "../../../components/ui/LoadingState";
import ShowErrorNotification from "../../../components/ui/ShowErrorNotification";


const PAGE_TITLE = {
  MATH: "HKDSE & HKCEE Maths Past Papers",
  PHY: "HKDSE Physics Past Papers",
  M1: "HKDSE Maths M1 (Calculus and Statistics) Past Papers",
};

const STATUS_COLOR = { approved: "blue", draft: "yellow", none: "gray" };

/** One question number button, coloured by availability. */
function QChip({ q, isAdmin, onOpen }) {
  const usable = q.ready || isAdmin;
  const label = qnoLabel(q);
  const tip = q.ready
    ? `${topicLabel(q)} — practise with new numbers`
    : isAdmin
      ? `${q.templateStatus === "draft" ? "Draft" : "No template"}${q.hasImage ? "" : " · no scan"} — open review`
      : `${topicLabel(q)} — coming soon`;
  // Native title instead of a Mantine Tooltip: a paper list can hold thousands of chips.
  return (
    <UnstyledButton title={tip} onClick={() => usable && onOpen(q)} style={{ cursor: usable ? "pointer" : "default" }}>
      <Badge
        size="lg"
        radius="sm"
        w={46}
        variant={q.ready ? "filled" : q.templateStatus === "draft" && isAdmin ? "light" : "outline"}
        color={isAdmin ? STATUS_COLOR[q.templateStatus] : q.ready ? "blue" : "gray"}
        style={{ opacity: usable ? 1 : 0.55, textDecoration: isAdmin && !q.hasImage ? "line-through" : undefined }}
      >
        {label}
      </Badge>
    </UnstyledButton>
  );
}

const topicLabel = (q) => `${typeLabel(q)} · ${q.topics?.length ? q.topics.join(", ") : "untagged"}`;

/** Heading a question is listed under: its paper section (year view) or its paper (topic view). */
const groupKey = (q, groupBy) => {
  if (groupBy !== "type") return paperTitle(q.exam, q.paper);
  if (q.subject === "PHY") return physicsGroup(q);
  if (q.subject === "M1") return m1Group(q);
  return categoryLabel(q.subject, categoryOf(q.type));
};

function QuestionGrid({ items, isAdmin, onOpen, groupBy = "type" }) {
  const groups = useMemo(() => {
    const map = new Map();
    for (const q of items) {
      const k = groupKey(q, groupBy);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(q);
    }
    return [...map.entries()];
  }, [items, groupBy]);
  return (
    <Stack gap="sm">
      {groups.map(([k, qs]) => (
        <div key={k}>
          <Text size="sm" fw={600} mb={4}>{k}</Text>
          <Group gap={6}>
            {qs.map((q) => <QChip key={q._id} q={q} isAdmin={isAdmin} onOpen={onOpen} />)}
          </Group>
        </div>
      ))}
    </Stack>
  );
}

/**
 * Past-paper bank home: browse every HKDSE / HKCEE Maths or HKDSE Physics question by year
 * or by topic, and start randomised practice.
 */
export default function BrowsePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const view = params.get("view") || "topic";
  const subject = SUBJECT_LABEL[params.get("subject")] ? params.get("subject") : "MATH";
  // HKCEE papers exist for Maths only
  const exam = subject === "MATH" ? params.get("exam") || "DSE" : "DSE";
  const topicGroups = topicGroupsFor(subject);
  const typeParam = params.get("type") || "";
  // "MC" or "SQ,LQ" (short + long questions together); empty = both
  const categories = typeParam ? [...new Set(typeParam.split(",").map(categoryOf))] : ["MC", "SQLQ"];
  const types = categoriesToTypes(categories);
  const readyOnly = params.get("ready") === "1";
  const status = params.get("status") || "";
  const topicParam = params.get("topic") || "";
  const topicFilter = useMemo(() => topicParam.split(",").filter(Boolean), [topicParam]);

  const [items, setItems] = useState(null);
  // Expanded papers in the year view; only these render their question chips.
  const [openPapers, setOpenPapers] = useState([]);

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v === "" || v === null || (Array.isArray(v) && !v.length)) next.delete(k);
    else next.set(k, Array.isArray(v) ? v.join(",") : v);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    setItems(null);
    fetchQuestions({
      subject,
      exam: exam === "ALL" ? undefined : exam,
      type: types.length === 3 ? undefined : types,
      ready: readyOnly ? "1" : undefined,
      status: isAdmin ? status : undefined,
    })
      .then(setItems)
      .catch(ShowErrorNotification);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, exam, types.join(), readyOnly, status, isAdmin]);

  const filtered = useMemo(
    () => (items || []).filter((q) => !topicFilter.length || q.topics.some((t) => topicFilter.includes(t))),
    [items, topicFilter],
  );

  const open = (q) => {
    if (isAdmin) {
      sessionStorage.setItem(REVIEW_QUEUE_KEY, JSON.stringify(filtered.map((x) => x._id)));
      navigate(`/pastpaper/review/${q._id}`);
    } else navigate(`/pastpaper/q/${q._id}`);
  };

  const practise = (extra) => {
    const sp = new URLSearchParams({ subject, ...extra });
    if (types.length !== 3) sp.set("type", types.join(","));
    if (exam !== "ALL" && !extra.paper) sp.set("exam", exam);
    navigate(`/pastpaper/practice?${sp}`);
  };

  const byPaper = useMemo(() => {
    const map = new Map();
    for (const q of filtered) {
      const k = `${q.exam}|${q.paper}`;
      if (!map.has(k)) map.set(k, { exam: q.exam, paper: q.paper, sortKey: q.sortKey, items: [] });
      map.get(k).items.push(q);
    }
    return [...map.values()].sort((a, b) => b.sortKey - a.sortKey);
  }, [filtered]);

  const byTopic = useMemo(() => {
    const map = {};
    for (const q of filtered) for (const t of q.topics) (map[t] ||= []).push(q);
    return map;
  }, [filtered]);

  const untagged = filtered.filter((q) => !q.topics.length);
  const readyCount = filtered.filter((q) => q.ready).length;

  return (
    <Container size="lg" py="lg">
      <Stack gap="md">
        <div>
          <Title order={2}>{PAGE_TITLE[subject]}</Title>
          <Text c="dimmed">
            Every past-paper question, by year or by topic. Practice questions are re-typed versions of the
            real ones with <b>new numbers and figures every time</b>, and a worked solution for your numbers.
          </Text>
        </div>

        <Paper withBorder p="sm" radius="md">
          <Group gap="md" wrap="wrap">
            <SegmentedControl value={subject} onChange={(v) => {
              const next = new URLSearchParams(params);
              next.delete("topic");
              next.delete("exam");
              if (v === "MATH") next.delete("subject");
              else next.set("subject", v);
              setParams(next, { replace: true });
            }}
              data={Object.entries(SUBJECT_LABEL).map(([value, label]) => ({ value, label }))} />
            <SegmentedControl value={view} onChange={(v) => setParam("view", v)}
              data={[{ label: "By topic", value: "topic" }, { label: "By year", value: "year" }]} />
            {subject === "MATH" && (
              <SegmentedControl value={exam} onChange={(v) => setParam("exam", v)}
                data={[{ label: "HKDSE", value: "DSE" }, { label: "HKCEE", value: "CE" }, { label: "All", value: "ALL" }]} />
            )}
            {subject !== "M1" && (
              <Chip.Group multiple value={categories}
                onChange={(v) => v.length && setParam("type", v.length === 2 ? [] : categoriesToTypes(v))}>
                <Group gap={6}>
                  <Chip value="MC" size="sm">MC</Chip>
                  <Chip value="SQLQ" size="sm">{subject === "PHY" ? "Structured" : "SQ & LQ"}</Chip>
                </Group>
              </Chip.Group>
            )}
            {view === "year" && (
              <MultiSelect placeholder="Filter topics" size="xs" w={220} searchable clearable value={topicFilter}
                onChange={(v) => setParam("topic", v)}
                data={topicGroups.map((g) => ({ group: g.strand, items: g.topics.map((t) => ({ value: t.code, label: `${t.code} · ${t.name}` })) }))} />
            )}
            <Switch label="Practice-ready only" checked={readyOnly} onChange={(e) => setParam("ready", e.currentTarget.checked ? "1" : "")} />
            {isAdmin && (
              <Select size="xs" w={150} placeholder="Template status" clearable value={status || null}
                onChange={(v) => setParam("status", v || "")}
                data={[{ value: "none", label: "No template" }, { value: "draft", label: "Draft" }, { value: "approved", label: "Approved" }]} />
            )}
          </Group>
          {items && (
            <Text size="xs" c="dimmed" mt={6}>
              {filtered.length} questions · {readyCount} ready to practise
              {isAdmin && " · admin view: click any question to review (blue = approved, yellow = draft, struck-through = no scan)"}
            </Text>
          )}
        </Paper>

        {!items ? (
          <LoadingState />
        ) : view === "year" ? (
          <Accordion variant="separated" multiple value={openPapers} onChange={setOpenPapers}>
            {byPaper.map((p) => {
              const ready = p.items.filter((q) => q.ready).length;
              return (
                <Accordion.Item key={`${p.exam}${p.paper}`} value={`${p.exam}${p.paper}`}>
                  <Accordion.Control>
                    <Group justify="space-between" pr="md">
                      <Text fw={600}>{paperTitle(p.exam, p.paper)}</Text>
                      <Group gap={6}>
                        <Badge variant="light" color="gray">{p.items.length} questions</Badge>
                        <Badge variant="light" color={ready ? "blue" : "gray"}>{ready} ready</Badge>
                      </Group>
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    {openPapers.includes(`${p.exam}${p.paper}`) && <Stack>
                      <QuestionGrid items={p.items} isAdmin={isAdmin} onOpen={open} />
                      <Group>
                        <Button size="xs" leftSection={<IconPlayerPlay size={14} />} disabled={!ready}
                          onClick={() => practise({ paper: p.paper, exam: p.exam, count: Math.min(ready, 20) })}>
                          Practise this paper ({ready})
                        </Button>
                      </Group>
                    </Stack>}
                  </Accordion.Panel>
                </Accordion.Item>
              );
            })}
          </Accordion>
        ) : (
          <Stack gap="lg">
            {topicGroups.map((g) => (
              <div key={g.strand}>
                <Title order={4} mb="xs">{g.strand}</Title>
                <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
                  {g.topics.map((t) => {
                    const qs = byTopic[t.code] || [];
                    const ready = qs.filter((q) => q.ready).length;
                    return <TopicCard key={t.code} topic={t} qs={qs} ready={ready} isAdmin={isAdmin} onOpen={open}
                      onPractise={() => practise({ topic: t.code, count: 10 })} />;
                  })}
                </SimpleGrid>
              </div>
            ))}
            {untagged.length > 0 && (
              <Card withBorder>
                <Text fw={600} mb="xs">Not yet tagged by topic ({untagged.length})</Text>
                <Text size="sm" c="dimmed" mb="sm">
                  {subject === "MATH" ? "Mostly HKCEE questions" : "Tagged as their templates are written"} — browse them by year.
                </Text>
                {isAdmin && <QuestionGrid items={untagged.slice(0, 120)} isAdmin onOpen={open} groupBy="paper" />}
              </Card>
            )}
          </Stack>
        )}
      </Stack>
    </Container>
  );
}

function TopicCard({ topic, qs, ready, isAdmin, onOpen, onPractise }) {
  const [openList, setOpenList] = useState(false);
  return (
    <Card withBorder radius="md" padding="md">
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <div>
          <Text fw={600}>{topic.name}</Text>
          <Text size="xs" c="dimmed">{topic.code} · {qs.length} questions · {ready} ready</Text>
        </div>
      </Group>
      <Group mt="sm" gap="xs">
        <Button size="xs" leftSection={<IconPlayerPlay size={14} />} disabled={!ready} onClick={onPractise}>
          Practise
        </Button>
        <Button size="xs" variant="default" disabled={!qs.length} onClick={() => setOpenList((o) => !o)}>
          {openList ? "Hide" : "Show"} questions
        </Button>
      </Group>
      {openList && (
        <div style={{ marginTop: 12 }}>
          <QuestionGrid items={qs} isAdmin={isAdmin} onOpen={onOpen} groupBy="paper" />
        </div>
      )}
    </Card>
  );
}

