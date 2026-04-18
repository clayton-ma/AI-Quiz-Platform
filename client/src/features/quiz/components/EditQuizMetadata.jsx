import React, { useState, useEffect, useCallback } from "react";
import {
  TextInput,
  Textarea,
  Stack,
  Title,
  Text,
  Paper,
  Group,
  Switch,
  SimpleGrid,
  MultiSelect,
  Badge,
  Divider,
  ThemeIcon,
} from "@mantine/core";
import { IconSettings, IconInfoCircle, IconUsers } from "@tabler/icons-react";

/**
 * EditQuizMetadata component handles the quiz settings.
 * Optimized with local state and debounced dispatch to prevent parent re-renders on every keystroke.
 */
function EditQuizMetadata({ metadata, dispatch, groupsData }) {
  const [local, setLocal] = useState(metadata);

  // Configuration for status badges
  const STATUS_CONFIG = {
    published: { color: "green" },
    draft: { color: "gray" },
    archived: { color: "red" },
  };

  useEffect(() => {
    setLocal(metadata);
  }, [
    metadata.name,
    metadata.description,
    metadata.groupIds,
    metadata.status,
    metadata.instant_result,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      // Only dispatch if local state actually differs from metadata to avoid loops
      if (JSON.stringify(local) !== JSON.stringify(metadata)) {
        dispatch({ type: "SET_METADATA", payload: local });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [local, dispatch, metadata]);

  const handleChange = useCallback((field, value) => {
    setLocal((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleTextInput = (field) => (e) => handleChange(field, e.target.value);
  const handleSwitch = (field) => (e) =>
    handleChange(field, e.currentTarget.checked);

  return (
    <Paper withBorder p="xl" radius="md" shadow="sm">
      <Stack gap="lg">
        <Group justify="space-between" align="center">
          <Group gap="sm">
            <ThemeIcon variant="light" size="lg" radius="md">
              <IconSettings size={20} />
            </ThemeIcon>
            <Title order={4}>Quiz Configuration</Title>
          </Group>
          <Group gap="xs">
            <Badge
              color={STATUS_CONFIG[local.status]?.color || "blue"}
              variant="light"
              style={{ textTransform: "capitalize" }}
            >
              {local.status || "Draft"}
            </Badge>
          </Group>
        </Group>

        <Divider label="General Information" labelPosition="left" />

        <TextInput
          label="Quiz Title"
          placeholder="Enter quiz title"
          value={local.name || ""}
          onChange={handleTextInput("name")}
          required
          leftSection={<IconInfoCircle size={16} />}
        />

        <Textarea
          label="Description"
          placeholder="Enter quiz description"
          value={local.description || ""}
          onChange={handleTextInput("description")}
          minRows={3}
          autosize
        />

        <Divider label="Access & Results" labelPosition="left" />

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <MultiSelect
            label="Assign to Groups"
            leftSection={<IconUsers size={16} />}
            placeholder="Select groups"
            data={groupsData || []}
            value={local.groupIds || []}
            onChange={(val) => handleChange("groupIds", val)}
            required
            searchable
            nothingFoundMessage="Nothing found..."
          />

          <Stack justify="flex-end" pb={5}>
            <Switch
              label="Show instant results to students"
              description="Students will see their score immediately after submission"
              checked={!!local.instant_result}
              onChange={handleSwitch("instant_result")}
            />
          </Stack>
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}

export default React.memo(EditQuizMetadata);
