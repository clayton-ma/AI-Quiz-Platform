import React, { useEffect, useState } from "react";
import {
  Container,
  Table,
  Title,
  TextInput,
  Select,
  Group,
  Badge,
  ActionIcon,
  Paper,
  Text,
  Stack,
  ScrollArea,
  Button,
  useMantineTheme,
} from "@mantine/core";
import Pagination from "../../../components/ui/Pagination";
import { Search, Eye } from "tabler-icons-react";
import { fetchAttempts } from "../api";
import LoadingState from "../../../components/ui/LoadingState";
import parseLinkHeader from "../../../utils/parseLinkHeader";
import { useNavigate } from "react-router-dom";
import AttemptTable from "../components/AttemptTable";

export default function ListAttemptPage() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);
  const [paginationLinks, setPaginationLinks] = useState({});

  const navigate = useNavigate();

  const initAttempts = async () => {
    setLoading(true);
    try {
      const params = {
        page: page,
        limit: 10,
        search: search || undefined,
      };

      const response = await fetchAttempts(params);
      if (response) {
        setAttempts(response.attempts || []);
        const linkHeader = response.headers?.link || "";
        const links = parseLinkHeader(linkHeader);
        setPaginationLinks(links);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initAttempts();
  }, [page, search]);

  return (
    <Container size="lg" py="xl">
      <Stack spacing="md">
        <Group justify="space-between">
          <Title order={2}>My Quiz Attempts</Title>
        </Group>

        <Paper withBorder p="md" radius="md">
          <Group grow wrap="wrap">
            <TextInput
              placeholder="Search by name..."
              leftSection={<Search size={16} />}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
            />
          </Group>
        </Paper>

        <Paper withBorder radius="md">
          <ScrollArea>
            {loading ? (
              <LoadingState py="xl" size="lg" />
            ) : (
              <AttemptTable attempts={attempts} />
            )}
          </ScrollArea>
        </Paper>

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
