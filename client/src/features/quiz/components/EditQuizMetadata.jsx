import React, { useState, useEffect, useCallback, useMemo } from "react";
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
export default function EditQuizMetadata({ metadata, dispatch, groupsData }) {
  const [local, setLocal] = useState(metadata);
  const [isSyncing, setIsSyncing] = useState(false);

  // Configuration for status badges
  const STATUS_CONFIG = useMemo(
    () => ({
      published: { color: "green" },
      draft: { color: "gray" },
      archived: { color: "red" },
    }),
    [],
  );

  // Keep local state in sync when parent metadata changes (e.g. after a save or initial load)
  useEffect(() => {
    setLocal(metadata);
  }, [
    metadata.name,
    metadata.description,
    metadata.groupIds,
    metadata.status,
    metadata.instant_result,
  ]);

  // Debounce effect: Sync local changes to the parent reducer after 300ms of inactivity
  useEffect(() => {
    const timer = setTimeout(() => {
      // Only dispatch if local state actually differs from metadata to avoid loops
      if (JSON.stringify(local) !== JSON.stringify(metadata)) {
        setIsSyncing(true);
        dispatch({ type: "SET_METADATA", payload: local });
        setIsSyncing(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [local, dispatch, metadata]);

  const handleChange = useCallback((field, value) => {
    setLocal((prev) => ({ ...prev, [field]: value }));
  }, []);

  // Helper handlers for different input types
  const handleTextInput = (field) => (e) => handleChange(field, e.target.value);
  const handleSwitch = (field) => (e) =>
    handleChange(field, e.currentTarget.checked);

  // UI for quiz metadata editing, including title, description, group assignment, and instant result toggle
  return (
    // Main container for quiz settings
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
            {/* Status indicator */}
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

        {/* Quiz Title Input */}
        <TextInput
          label="Quiz Title"
          placeholder="Enter quiz title"
          value={local.name || ""}
          onChange={handleTextInput("name")}
          required
          leftSection={<IconInfoCircle size={16} />}
        />

        {/* Quiz Description Input */}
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
          {/* Group Assignment MultiSelect */}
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

          {/* Instant Results Toggle */}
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
