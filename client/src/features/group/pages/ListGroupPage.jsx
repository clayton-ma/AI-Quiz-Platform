import { useEffect, useState } from "react";
import {
  Container,
  Title,
  Group,
  Button,
  Stack,
  SimpleGrid,
} from "@mantine/core";
import { fetchGroups } from "../api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/app/providers/AuthContext";
import GroupCards from "../components/GroupCard";
import LoadingState from "../../../components/ui/LoadingState";
import CreateGroupModal from "../components/CreateGroupModal";

export default function ListGroup() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpened, setModalOpened] = useState(false);

  useEffect(() => {
    setLoading(true);
    const groupInfo = async () => {
      try {
        const fetchedGroups = await fetchGroups();
        if (fetchedGroups) {
          setGroups(fetchedGroups);
        }
      } catch (error) {
        console.error("Error fetching groups:", error);
      } finally {
        setLoading(false);
      }
    };
    groupInfo();
  }, []);

  const navigate = useNavigate();

  // Sort groups: Admins first, then Members
  const sortedGroups = [...groups].sort((a, b) => {
    const aIsAdmin = a.role === "admin";
    const bIsAdmin = b.role === "admin";
    if (aIsAdmin && !bIsAdmin) return -1;
    if (!aIsAdmin && bIsAdmin) return 1;
    return 0;
  });

  return (
    <Container size="lg" py="xl">
      <CreateGroupModal
        opened={modalOpened}
        onClose={() => setModalOpened(false)}
      />
      <Stack gap="xl">
        <Group justify="space-between">
          <Title order={2}>My Groups</Title>
          <Button onClick={() => setModalOpened(true)}>Create New Group</Button>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
          {loading ? (
            <LoadingState py="xl" size="lg" />
          ) : (
            sortedGroups.map((group) => (
              <GroupCards key={group._id} group={group} />
            ))
          )}
        </SimpleGrid>
      </Stack>
    </Container>
  );
}
