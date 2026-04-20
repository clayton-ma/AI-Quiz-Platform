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

/**
 * ListGroup component displays a paginated and searchable list of groups
 * the user belongs to, with options to filter by role and create new groups.
 */
export default function ListGroup() {
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const [modalOpened, setModalOpened] = useState(false);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("All");
  const [page, setPage] = useState(1);
  const [paginationLinks, setPaginationLinks] = useState({});

  /**
   * Fetches groups from the API based on current filters and pagination.
   * Updates local state with group data and pagination links.
   */
  const fetchGroupData = async () => {
    setLoading(true);
    try {
      const params = {
        page: page,
        limit: 12,
        search: search || undefined,
        role:
          filterRole && filterRole !== "All"
            ? filterRole.toLowerCase()
            : undefined,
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

  // Re-fetch data when page, search query, or role filter changes
  useEffect(() => {
    fetchGroupData();
  }, [page, search, filterRole]);

  // Client side sort groups: Admins first, then Members
  const sortedGroups = [...groups].sort((a, b) => {
    const aIsAdmin = a.role === "admin";
    const bIsAdmin = b.role === "admin";
    if (aIsAdmin && !bIsAdmin) return -1;
    if (!aIsAdmin && bIsAdmin) return 1;
    return 0;
  });

  return (
    <Container size="lg" py="xl">
      {/* Modal for group creation */}
      <CreateGroupModal
        opened={modalOpened}
        onClose={() => setModalOpened(false)}
      />

      <Stack gap="lg">
        <Group justify="space-between">
          <Title order={2}>My Groups</Title>
          {/* Create Group Button to open modal */}
          <Button
            leftSection={<Plus size={18} />}
            onClick={() => setModalOpened(true)}
          >
            Create New Group
          </Button>
        </Group>

        {/* Search and Filter Controls */}
        <Paper withBorder p="md" radius="md">
          <Group wrap="nowrap" justify="space-between">
            <TextInput
              placeholder="Search groups..."
              leftSection={<Search size={16} />}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              onChangeCapture={() => setPage(1)}
              style={{ flex: 1 }}
            />
            <Select
              placeholder="Filter by role"
              data={["All", "Admin", "Member"]}
              value={filterRole}
              onChange={(val) => {
                setFilterRole(val);
                setPage(1); // Reset to first page on filter change
              }}
              style={{ width: 150 }}
              labelProps={{ style: { display: "none" } }}
            />
          </Group>
        </Paper>

        {/* Group Grid Section */}
        {loading ? (
          <LoadingState py="xl" size="lg" />
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
            {sortedGroups.map((group) => (
              <GroupCards key={group._id} group={group} />
            ))}
          </SimpleGrid>
        )}

        {/* Pagination Controls */}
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
