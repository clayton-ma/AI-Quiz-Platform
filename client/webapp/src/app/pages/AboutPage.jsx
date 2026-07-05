import { Container, Title, Text, Paper, Stack } from "@mantine/core";

export default function About() {
  return (
    <Container size="md" py="xl">
      <Paper withBorder p="xl" radius="md" shadow="sm">
        <Stack gap="md">
          <Title order={1}>About This Project</Title>
          <Text size="lg">
            Welcome to the AI Quiz platform. This application is developed by
            Clayton Ma as part of my{" "}
            <strong>IFN666 assignment 2 project</strong>.
          </Text>
          <Text>
            The goal of this project is to demonstrate a full-stack web
            application capable of managing interactive quizzes, user
            authentication, and collaborative study groups using modern
            technologies like React, Mantine, and React Router.
          </Text>
        </Stack>
      </Paper>
    </Container>
  );
}
