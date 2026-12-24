import { useMemo, useState } from "react";
import {
  Alert, Badge, Box, Button, Card, Collapse, Divider, Group, Paper, Radio, SimpleGrid, Stack, Table, Text, Tooltip,
} from "@mantine/core";
import { IconArrowsShuffle, IconBulb, IconCheck, IconHistory, IconX } from "@tabler/icons-react";
import MathText from "./MathText";
import Figure from "./Figure";
import { instantiate, ORIGINAL, randomSeed } from "../engine/instantiate";
import { topicName } from "../topics";

import { paperLabel, typeLabel } from "../labels";

function Steps({ steps }) {
  if (!steps?.length) return null;
  return (
    <Stack gap={6}>
      {steps.map((s, i) => (
        <MathText key={i} text={s} component="div" />
      ))}
    </Stack>
  );
}

/**
 * Self-mark control for one part: student awards 0..marks after reading the solution.
 */
function SelfMark({ marks, value, onChange }) {
  const max = marks || 1;
  return (
    <Group gap={4}>
      <Text size="sm" c="dimmed">Your marks:</Text>
      {Array.from({ length: max + 1 }, (_, m) => (
        <Button key={m} size="compact-sm" variant={value === m ? "filled" : "default"}
          color={m === max ? "teal" : m === 0 ? "red" : "blue"} onClick={() => onChange(m)}>
          {m}
        </Button>
      ))}
      <Text size="sm" c="dimmed">/ {max}</Text>
    </Group>
  );
}

/**
 * Renders a past-paper question from its template, with its own randomised numbers.
 *
 * @param {Object} props
 * @param {Object} props.question - PastQuestion with `template`.
 * @param {Object} [props.template] - Overrides question.template (review preview).
 * @param {string} [props.seed] - Initial seed; ORIGINAL reproduces the real paper.
 *   (Remount with a new `key` to start over with another seed.)
 * @param {Function} [props.onResult] - Called with { score, max } once the student has
 *   checked an MC answer or self-marked every part.
 * @param {Function} [props.onSeedChange]
 * @param {boolean} [props.showSource=true]
 */
export default function QuestionCard({ question, template, seed: initialSeed, onResult, onSeedChange, showSource = true }) {
  const tpl = template ?? question.template;
  const [seed, setSeed] = useState(initialSeed || randomSeed());
  const [selected, setSelected] = useState(null);
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [selfMarks, setSelfMarks] = useState({});

  const { inst, error } = useMemo(() => {
    try {
      return { inst: instantiate(tpl, seed), error: null };
    } catch (e) {
      return { inst: null, error: e.message };
    }
  }, [tpl, seed]);

  const reset = (newSeed) => {
    setSeed(newSeed);
    setSelected(null);
    setChecked(false);
    setRevealed({});
    setSelfMarks({});
    onSeedChange?.(newSeed);
  };

  const isMC = question.type === "MC";
  const parts = inst?.parts?.length ? inst.parts : inst ? [{ label: null, text: "", marks: question.marks, answer: inst.answer, steps: inst.steps }] : [];
  const totalMarks = parts.reduce((s, p) => s + (p.marks || 1), 0);

  const markPart = (i, m) => {
    const next = { ...selfMarks, [i]: m };
    setSelfMarks(next);
    if (Object.keys(next).length === parts.length)
      onResult?.({ score: Object.values(next).reduce((a, b) => a + b, 0), max: totalMarks });
  };

  const checkMC = () => {
    setChecked(true);
    setRevealed({ mc: true });
    onResult?.({ score: Number(selected) === inst.correctIndex ? 1 : 0, max: 1 });
  };

  return (
    <Card withBorder radius="md" padding="lg">
      <Group justify="space-between" mb="sm" wrap="wrap">
        <Group gap="xs">
          {showSource && <Text fw={600} size="sm">{paperLabel(question)}</Text>}
          <Badge variant="light">{typeLabel(question)}</Badge>
          {question.marks ? <Badge variant="outline" color="gray">{question.marks} marks</Badge> : null}
          {question.topics?.map((t) => (
            <Tooltip key={t} label={topicName(t)}><Badge variant="dot" color="grape">{t}</Badge></Tooltip>
          ))}
          {question.accuracy != null && (
            <Tooltip label="Candidates answering correctly in the real exam (HKEAA)">
              <Badge variant="light" color={question.accuracy >= 0.7 ? "teal" : question.accuracy >= 0.5 ? "yellow" : "red"}>
                {Math.round(question.accuracy * 100)}% correct
              </Badge>
            </Tooltip>
          )}
        </Group>
        <Group gap="xs">
          <Button size="xs" variant="light" leftSection={<IconArrowsShuffle size={14} />} onClick={() => reset(randomSeed())}>
            New numbers
          </Button>
          <Tooltip label="Numbers as printed in the real paper">
            <Button size="xs" variant={seed === ORIGINAL ? "filled" : "default"} leftSection={<IconHistory size={14} />}
              onClick={() => reset(ORIGINAL)}>
              Original
            </Button>
          </Tooltip>
        </Group>
      </Group>

      {error && <Alert color="red" title="This question could not be generated">{error}</Alert>}

      {inst && (
        <Stack gap="md">
          <MathText text={inst.stem} component="div" style={{ lineHeight: 1.7 }} />

          {inst.table && (
            <Table withTableBorder withColumnBorders w="auto" style={{ alignSelf: "flex-start" }}>
              {inst.table.header && (
                <Table.Thead>
                  <Table.Tr>{inst.table.header.map((c, i) => <Table.Th key={i}><MathText text={c} /></Table.Th>)}</Table.Tr>
                </Table.Thead>
              )}
              <Table.Tbody>
                {inst.table.rows.map((r, i) => (
                  <Table.Tr key={i}>{r.map((c, j) => <Table.Td key={j}><MathText text={c} /></Table.Td>)}</Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}

          {inst.figure && (
            <Box style={{ alignSelf: "center" }}>
              <Figure figure={inst.figure} />
            </Box>
          )}

          {isMC && inst.choices && (
            <>
              <Radio.Group value={selected} onChange={(v) => !checked && setSelected(v)}>
                {/* graph options are laid out two per row, like the paper */}
                <SimpleGrid cols={inst.choices.some((c) => c.figure) ? { base: 1, xs: 2 } : 1} spacing="xs" verticalSpacing="xs">
                  {inst.choices.map((c, i) => {
                    const isCorrect = i === inst.correctIndex;
                    const color = checked ? (isCorrect ? "teal" : String(i) === selected ? "red" : undefined) : undefined;
                    return (
                      <Paper key={i} withBorder p="xs" radius="sm"
                        style={color ? { borderColor: `var(--mantine-color-${color}-6)`, background: `var(--mantine-color-${color}-0)` } : undefined}>
                        <Radio value={String(i)} disabled={checked}
                          label={<Group gap={8}><Text fw={600}>{String.fromCharCode(65 + i)}.</Text><MathText text={c.text} /></Group>} />
                        {c.figure && (
                          <Box mt={4} style={{ cursor: checked ? "default" : "pointer" }} onClick={() => !checked && setSelected(String(i))}>
                            <Figure figure={c.figure} />
                          </Box>
                        )}
                      </Paper>
                    );
                  })}
                </SimpleGrid>
              </Radio.Group>
              <Group>
                {!checked ? (
                  <Button onClick={checkMC} disabled={selected === null}>Check answer</Button>
                ) : Number(selected) === inst.correctIndex ? (
                  <Badge size="lg" color="teal" leftSection={<IconCheck size={14} />}>Correct</Badge>
                ) : (
                  <Badge size="lg" color="red" leftSection={<IconX size={14} />}>
                    Answer: {String.fromCharCode(65 + inst.correctIndex)}
                  </Badge>
                )}
                {!checked && inst.steps?.length > 0 && (
                  <Button variant="subtle" onClick={() => setRevealed({ mc: !revealed.mc })}>
                    {revealed.mc ? "Hide" : "Show"} solution
                  </Button>
                )}
              </Group>
              <Collapse in={!!revealed.mc}>
                <Paper p="md" bg="gray.0" radius="sm"><Steps steps={inst.steps} /></Paper>
              </Collapse>
            </>
          )}

          {!isMC && (
            <Stack gap="sm">
              {parts.map((p, i) => (
                <Paper key={i} withBorder p="md" radius="sm">
                  <Group align="flex-start" wrap="nowrap" gap="sm">
                    {p.label && <Text fw={600}>({p.label})</Text>}
                    <Box style={{ flex: 1 }}>
                      <MathText text={p.text} component="div" style={{ lineHeight: 1.7 }} />
                      {p.figure && <Box my="xs" style={{ textAlign: "center" }}><Figure figure={p.figure} /></Box>}
                      {p.marks ? <Text size="xs" c="dimmed" ta="right">({p.marks} mark{p.marks > 1 ? "s" : ""})</Text> : null}
                    </Box>
                  </Group>
                  <Group mt="xs">
                    <Button size="xs" variant="light" leftSection={<IconBulb size={14} />}
                      onClick={() => setRevealed({ ...revealed, [i]: !revealed[i] })}>
                      {revealed[i] ? "Hide" : "Show"} solution
                    </Button>
                  </Group>
                  <Collapse in={!!revealed[i]}>
                    <Divider my="sm" />
                    <Stack gap="sm">
                      <Steps steps={p.steps} />
                      {p.answer && (
                        <Group gap={6}><Text fw={600} size="sm">Answer:</Text><MathText text={p.answer} /></Group>
                      )}
                      <SelfMark marks={p.marks} value={selfMarks[i]} onChange={(m) => markPart(i, m)} />
                    </Stack>
                  </Collapse>
                </Paper>
              ))}
              {Object.keys(selfMarks).length === parts.length && parts.length > 0 && (
                <Badge size="lg" variant="light">
                  Self-marked: {Object.values(selfMarks).reduce((a, b) => a + b, 0)} / {totalMarks}
                </Badge>
              )}
            </Stack>
          )}
        </Stack>
      )}
    </Card>
  );
}
