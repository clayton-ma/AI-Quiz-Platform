import React from "react";
import {
  TextInput,
  Textarea,
  Stack,
  Title,
  Paper,
  Select,
  Switch,
  MultiSelect,
} from "@mantine/core";

export default function EditQuizMetadata({
  quizDetails,
  setQuizDetails,
  groupsData,
}) {
  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="sm">
        <Title order={4}>Quiz Details</Title>
        <TextInput
          label="Quiz Title"
          placeholder="Enter quiz title"
          value={quizDetails.title}
          onChange={(e) =>
            setQuizDetails({ ...quizDetails, title: e.target.value })
          }
          required
        />
        <Textarea
          label="Description"
          placeholder="Enter quiz description"
          value={quizDetails.description}
          onChange={(e) =>
            setQuizDetails({ ...quizDetails, description: e.target.value })
          }
          minRows={2}
        />
        <MultiSelect
          label="Assign to Groups"
          placeholder="Select groups"
          data={groupsData || []}
          value={quizDetails.groupIds}
          onChange={(val) => setQuizDetails({ ...quizDetails, groupIds: val })}
          required
          searchable
          nothingFoundMessage="Nothing found..."
          hidePickedOptions
        />
        <Select
          label="Status"
          disabled={true}
          data={[
            { value: "draft", label: "Draft" },
            { value: "published", label: "Published" },
          ]}
          value={quizDetails.status}
          onChange={(val) => setQuizDetails({ ...quizDetails, status: val })}
        />
        <Switch
          label="Show instant results to students"
          checked={quizDetails.instant_result}
          onChange={(e) =>
            setQuizDetails({
              ...quizDetails,
              instant_result: e.currentTarget.checked,
            })
          }
        />
      </Stack>
    </Paper>
  );
}
