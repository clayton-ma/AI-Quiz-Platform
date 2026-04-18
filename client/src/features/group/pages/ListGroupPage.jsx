import { useEffect, useState } from "react";
import {
  Container,
  Title,
  Group,
  Button,
  Stack,
  SimpleGrid,
  TextInput,
  Paper,
  Select,
} from "@mantine/core";
import { fetchGroups } from "../api";
import GroupCards from "../components/GroupCard";
import LoadingState from "../../../components/ui/LoadingState";
import CreateGroupModal from "../components/CreateGroupModal";
import Pagination from "../../../components/ui/Pagination";
import parseLinkHeader from "../../../utils/parseLinkHeader";
import ShowErrorNotification from "@/components/ui/ShowErrorNotification";
import { Search, Plus } from "tabler-icons-react";

export default function ListGroup() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpened, setModalOpened] = useState(false);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("All");
  const [page, setPage] = useState(1);
  const [paginationLinks, setPaginationLinks] = useState({});

  const groupInfo = async () => {
    setLoading(true);
    try {
      const params = {
        page: page,
        limit: 12,
        search: search || undefined,
        role: filterRole !== "All" ? filterRole.toLowerCase() : undefined,
      };

      const response = await fetchGroups(params);
      if (response) {
        const fetchedGroups = response.data;
        setGroups(fetchedGroups);
        const linkHeader = response.linkHeader || "";
        const links = parseLinkHeader(linkHeader);
        setPaginationLinks(links);
      }
    } catch (errors) {
      ShowErrorNotification(errors);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    groupInfo();
  }, [page, search, filterRole]);

  // Sort groups: Admins first, then Members (if role is present in the response)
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
          <Button
            leftSection={<Plus size={18} />}
            onClick={() => setModalOpened(true)}
          >
            Create New Group
          </Button>
        </Group>

        <Paper withBorder p="md" radius="md">
          <Group wrap="nowrap" justify="space-between">
            <TextInput
              placeholder="Search groups..."
              leftSection={<Search size={16} />}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              style={{ flex: 1 }}
            />
            <Select
              data={["All", "Admin", "Member"]}
              value={filterRole}
              onChange={(val) => {
                setFilterRole(val);
                setPage(1);
              }}
              style={{ width: 150 }}
              labelProps={{ style: { display: "none" } }}
            />
          </Group>
        </Paper>

        {loading ? (
          <LoadingState py="xl" size="lg" />
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
            {sortedGroups.map((group) => (
              <GroupCards key={group._id} group={group} />
            ))}
          </SimpleGrid>
        )}

        <Group justify="center" mt="md">
          <Pagination
            paginationLinks={paginationLinks}
            page={page}
            setPage={setPage}
          />
        </Group>
      </Stack>
    </Container>
  );
}
