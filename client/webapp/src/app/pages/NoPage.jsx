import { Container, Title, Text, Button, Group, Stack } from "@mantine/core";
import { useNavigate } from "react-router-dom";

export default function NoPage() {
  const navigate = useNavigate();

  return (
    <Container py={80}>
      <Stack align="center" gap="xl">
        <div
          style={{
            fontSize: "120px",
            fontWeight: 900,
            lineHeight: 1,
            color: "var(--mantine-color-gray-2)",
          }}
        >
          404
        </div>
        <Title ta="center" fw={900} fz="34px">
          You have found a secret place.
        </Title>
        <Text c="dimmed" size="lg" ta="center" style={{ maxWidth: "500px" }}>
          Unfortunately, this is only a 404 page. You may have mistyped the
          address, or the page has been moved to another URL.
        </Text>
        <Group justify="center">
          <Button variant="subtle" size="md" onClick={() => navigate("/")}>
            Take me back to home page
          </Button>
        </Group>
      </Stack>
    </Container>
  );
}
