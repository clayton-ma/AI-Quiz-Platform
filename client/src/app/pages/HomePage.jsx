import {
  Container,
  Title,
  Text,
  Button,
  Group,
  SimpleGrid,
  ThemeIcon,
  rem,
  Stack,
} from "@mantine/core";
import {
  IconBook,
  IconUsers,
  IconChartBar,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";

const features = [
  {
    icon: IconBook,
    title: "Interactive Quizzes",
    description:
      "Create and participate in dynamic quizzes designed to test and improve your knowledge across various subjects.",
  },
  {
    icon: IconUsers,
    title: "Collaborative Groups",
    description:
      "Join study groups, manage members, and collaborate with peers to achieve collective learning goals.",
  },
  {
    icon: IconChartBar,
    title: "Progress Tracking",
    description:
      "Monitor your performance with detailed scoring and history for every quiz you complete.",
  },
  {
    icon: IconShieldCheck,
    title: "Role Management",
    description:
      "Built-in administrative tools allow group leaders to manage content and member permissions effectively.",
  },
];

export default function Home() {
  const navigate = useNavigate();

  const items = features.map((feature) => (
    <div key={feature.title}>
      <ThemeIcon
        size={44}
        radius="md"
        variant="gradient"
        gradient={{ deg: 133, from: "blue", to: "cyan" }}
      >
        <feature.icon
          style={{ width: rem(26), height: rem(26) }}
          stroke={1.5}
        />
      </ThemeIcon>
      <Text fz="lg" mt="sm" fw={500}>
        {feature.title}
      </Text>
      <Text c="dimmed" fz="sm">
        {feature.description}
      </Text>
    </div>
  ));

  return (
    <Container size="lg" py={80}>
      <Stack gap={50}>
        <div style={{ textAlign: "center" }}>
          <Title order={1} fz={rem(48)} fw={900} mb="md">
            Master Your Skills with{" "}
            <Text
              component="span"
              variant="gradient"
              gradient={{ from: "blue", to: "cyan" }}
              inherit
            >
              QuizApp
            </Text>
          </Title>

          <Container p={0} size={600}>
            <Text size="lg" c="dimmed">
              The all-in-one platform for creating quizzes, managing study
              groups, and tracking your academic progress in real-time.
            </Text>
          </Container>

          <Group justify="center" mt="xl">
            <Button size="lg" onClick={() => navigate("/auth/register")}>
              Get Started
            </Button>
            <Button
              variant="default"
              size="lg"
              onClick={() => navigate("/about")}
            >
              Learn More
            </Button>
          </Group>
        </div>

        <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing={40} mt={50}>
          {items}
        </SimpleGrid>
      </Stack>
    </Container>
  );
}
