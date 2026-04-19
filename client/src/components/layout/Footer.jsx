import {
  Anchor,
  Container,
  Group,
  Text,
  SimpleGrid,
  Stack,
} from "@mantine/core";
import { Link } from "react-router-dom";
import { IconBrain } from '@tabler/icons-react';
import classes from "./Footer.module.css";

const data = [
  {
    title: "About",
    links: [
      { label: "Home", link: "/" },
      { label: "About Us", link: "/about" },
      { label: "Features", link: "#" },
    ],
  },
];

export default function Footer() {
  const groups = data.map((group) => {
    const links = group.links.map((link, index) => (
      <Anchor
        key={index}
        className={classes.link}
        component={Link}
        to={link.link}
      >
        {link.label}
      </Anchor>
    ));

    return (
      <div className={classes.wrapper} key={group.title}>
        <Text className={classes.title}>{group.title}</Text>
        {links}
      </div>
    );
  });

  return (
    <footer className={classes.footer}>
      <Container
        size="lg"
        className={classes.inner}
        display={{ base: "block", md: "flex" }}
      >
        <Stack className={classes.logo} gap="sm">
                      <Group gap={8} align="center">
              <IconBrain size={28} stroke={1.8} />
              <Text fw={700} size="lg" variant="gradient" gradient={{ from: "blue", to: "cyan" }}>
                QuizAI
              </Text>
            </Group>
          <Text size="xs" c="dimmed" className={classes.description}>
            AI-powered quiz platform for students and teachers.
          </Text>
        </Stack>
        <SimpleGrid cols={{ base: 1, sm: 3 }} className={classes.groups}>
          {groups}
        </SimpleGrid>
      </Container>
      <Container size="lg" className={classes.afterFooter}>
        <Text c="dimmed" size="sm">
          © {new Date().getFullYear()} AI-Quiz-Platform. All rights reserved.
        </Text>
      </Container>
    </footer>
  );
}
