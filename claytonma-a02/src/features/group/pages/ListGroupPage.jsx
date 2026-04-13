import React, { useEffect, useState } from "react";
import {
  Container,
  Title,
  Card,
  Text,
  Group,
  Button,
  Badge,
  Stack,
  SimpleGrid,
  ActionIcon,
  Tooltip,
} from "@mantine/core";
import { IconEdit, IconUsers, IconSettings } from "@tabler/icons-react";
import { fetchGroups } from "../api";
import { useNavigate } from "react-router-dom";

export default function ListGroup() {
  useEffect(() => {
    fetchGroups();
  }, []);

  const navigate = useNavigate();

  // Mock data for groups
  const [groups] = useState([
    {
      id: 1,
      name: "Study Group Alpha",
      description: "Mastering React and Mantine components.",
      role: "admin",
      memberCount: 12,
    },
    {
      id: 2,
      name: "Javascript Wizards",
      description: "Deep dive into ES6+ and Node.js.",
      role: "member",
      memberCount: 45,
    },
    {
      id: 3,
      name: "UI/UX Designers",
      description: "Sharing Figma tips and design systems.",
      role: "member",
      memberCount: 8,
    },
    {
      id: 4,
      name: "Project Management",
      description: "Agile workflows and sprint planning.",
      role: "admin",
      memberCount: 5,
    },
  ]);

  // Sort groups: Admins first, then Members
  const sortedGroups = [...groups].sort((a, b) => {
    if (a.role === "admin" && b.role !== "admin") return -1;
    if (a.role !== "admin" && b.role === "admin") return 1;
    return 0;
  });

  return (
    <Container size="lg" py="xl">
      <Stack gap="xl">
        <Group justify="space-between">
          <Title order={2}>My Groups</Title>
          <Button onClick={() => navigate("/group/create-group")}>
            Create New Group
          </Button>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
          {sortedGroups.map((group) => (
            <Card key={group.id} withBorder shadow="sm" radius="md" p="lg">
              <Group justify="space-between" mb="xs">
                <Badge
                  color={group.role === "admin" ? "blue" : "gray"}
                  variant="light"
                >
                  {group.role.toUpperCase()}
                </Badge>
                <Group gap={5}>
                  <IconUsers size={16} color="gray" />
                  <Text size="xs" c="dimmed">
                    {group.memberCount} members
                  </Text>
                </Group>
              </Group>

              <Title order={4} mb="sm">
                {group.name}
              </Title>

              <Text size="sm" c="dimmed" mb="xl" lineClamp={2}>
                {group.description}
              </Text>

              <Group justify="flex-end" mt="auto">
                {group.role === "admin" ? (
                  <Button
                    variant="light"
                    leftSection={<IconSettings size={16} />}
                    onClick={() => navigate("/group/edit-group")}
                  >
                    Manage Group
                  </Button>
                ) : (
                  <Button variant="subtle" color="gray" disabled>
                    View Only
                  </Button>
                )}
              </Group>
            </Card>
          ))}
        </SimpleGrid>
      </Stack>
    </Container>
  );
}
