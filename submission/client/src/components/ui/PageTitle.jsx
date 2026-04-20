import { Stack, Group, ActionIcon, Title, Tooltip } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";

export default function PageTitle({ title, backLink, children }) {
  const navigate = useNavigate();
  return (
    <Stack gap="md" mb="lg">
      <Group justify="space-between" align="center" wrap="nowrap">
        <Group gap="sm" align="center">
          <Tooltip label="Go back" withArrow position="bottom">
            <ActionIcon
              aria-label="Go back"
              variant="light"
              size="lg"
              radius="md"
              onClick={() => navigate(backLink || "/quiz")}
            >
              <IconArrowLeft size={22} />
            </ActionIcon>
          </Tooltip>
          <Title order={2} style={{ lineHeight: 1.2 }}>
            {title}
          </Title>
        </Group>
        <Group gap="sm">{children}</Group>
      </Group>
    </Stack>
  );
}
