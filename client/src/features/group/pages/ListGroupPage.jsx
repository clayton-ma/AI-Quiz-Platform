import { useEffect, useState } from "react";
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
} from "@mantine/core";
import { IconUsers, IconSettings, IconShieldCheck } from "@tabler/icons-react";
import { fetchGroups } from "../api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/app/providers/AuthContext";
import GroupCards from "../components/GroupCards";

export default function ListGroup() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);

  useEffect(() => {
    const groupInfo = async () => {
      try {
        const fetchedGroups = await fetchGroups();
        if (fetchedGroups) {
          setGroups(fetchedGroups);
        }
      } catch (error) {
        console.error("Error fetching groups:", error);
      }
    };
    groupInfo();
  }, []);

  const navigate = useNavigate();

  // Sort groups: Admins first, then Members
  const sortedGroups = [...groups].sort((a, b) => {
    const aIsAdmin = a.admins.includes(user?._id);
    const bIsAdmin = b.admins.includes(user?._id);
    if (aIsAdmin && !bIsAdmin) return -1;
    if (!aIsAdmin && bIsAdmin) return 1;
    return 0;
  });

  return (
    <Container size="lg" py="xl">
      <Stack gap="xl">
        <Group justify="apart">
          <Title order={2}>My Groups</Title>
          <Button onClick={() => navigate("/group/create-group")}>
            Create New Group
          </Button>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
          {sortedGroups.map((group) => (
            <GroupCards key={group._id} group={group} />
          ))}
        </SimpleGrid>
      </Stack>
    </Container>
  );
}
