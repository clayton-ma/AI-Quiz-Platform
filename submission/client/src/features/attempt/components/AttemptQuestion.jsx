import { Card, Stack, Text, Radio, Group } from "@mantine/core";

/**
 * AttemptQuestion component renders a single question and its options for a quiz attempt.
 *
 * @param {Object} question - The question data including content and options
 * @param {number} index - The index of the question in the list
 * @param {string} selectedOptionId - The ID of the currently selected option
 * @param {Function} onSelect - Callback when an option is selected
 * @param {boolean} disabled - Whether the inputs should be disabled (e.g., during submission)
 */
export default function AttemptQuestion({
  question,
  index,
  selectedOptionId,
  onSelect,
  disabled,
}) {
  if (!question) return null;

  return (
    <Card withBorder shadow="sm" radius="md" p="lg">
      <Stack gap="md">
        {/* Question Header */}
        <Group justify="space-between">
          <Text fw={700} size="lg">
            Question {index + 1}
          </Text>
        </Group>

        {/* Question Content */}
        <Text size="md">{question.content}</Text>

        {/* Interactive Radio Group for Options */}
        <Radio.Group
          value={selectedOptionId || ""}
          onChange={onSelect}
          description="Select one answer"
        >
          <Stack gap="sm" mt="xs">
            {question.options?.map((option) => (
              <Radio
                key={option._id}
                value={option._id}
                label={option.content}
                disabled={disabled}
              />
            ))}
          </Stack>
        </Radio.Group>
      </Stack>
    </Card>
  );
}
