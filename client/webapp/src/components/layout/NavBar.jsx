import { useEffect, useState } from "react";
import {
  IconBook,
  IconChartPie3,
  IconChevronDown,
  IconCode,
  IconCoin,
  IconFingerprint,
  IconNotification,
  IconBrain
} from "@tabler/icons-react";

import {
  Anchor,
  Box,
  Burger,
  Button,
  Center,
  Collapse,
  Divider,
  Drawer,
  Group,
  HoverCard,
  ScrollArea,
  SimpleGrid,
  Text,
  ThemeIcon,
  UnstyledButton,
  useMantineTheme,
} from "@mantine/core";

import { useDisclosure } from "@mantine/hooks";
import classes from "./NavBar.module.css";

import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../app/providers/AuthContext";

/**
 * Navigation configuration array.
 * @property {string} label - Display text for the link
 * @property {string} href - Navigation path
 * @property {boolean} dropdown - Whether to show the features mega-menu
 * @property {boolean} auth - If true, only visible to logged-in users
 */
const NAV_ITEMS = [
  { label: "Home", href: "/", dropdown: false },
  { label: "About", href: "/about", dropdown: false, auth: false },
  { label: "Past Papers", href: "/pastpaper", dropdown: false },
  { label: "Quiz", href: "/quiz", auth: true },
  { label: "Group", href: "/group", auth: true },
  { label: "Profile", href: "/profile", auth: true },
];

/* ---------------- COMPONENT ---------------- */

/**
 * NavBar component provides the main navigation for the application.
 * It handles responsive design with a desktop horizontal menu and a mobile drawer,
 * and manages conditional rendering based on the user's authentication state.
 */
export default function NavBar() {
  const { user, clearUser } = useAuth();
  const navigate = useNavigate();
  const theme = useMantineTheme();

  // State management for mobile navigation drawer
  const [drawerOpened, { toggle: toggleDrawer, close: closeDrawer }] =
    useDisclosure(false);

  // State management for mobile dropdown/collapse menus
  const [linksOpened, { toggle: toggleLinks }] = useDisclosure(false);

  /**
   * Determine if user is authenticated based on context.
   * Used to toggle visibility of protected routes and auth buttons.
   */
  const isLoggedIn = !!user;

  /**
   * Redirects user to the login page.
   */
  const handleLogin = () => {
    navigate("/auth/login");
  };

  /**
   * Handles user logout process.
   * Clears authentication tokens from local storage and resets global auth state.
   */
  const handleLogout = () => {
    clearUser();
    navigate("/about");
  };

  /**
   * Redirects user to the registration page.
   */
  const handleSignup = () => {
    navigate("/auth/register");
  };

  /* ---------------- UI ---------------- */

  return (
    <Box>
      <header className={classes.header}>
        <Group justify="space-between" h="100%">
            <Group gap={8} align="center">
    <IconBrain size={28} stroke={1.8} />
    <Text fw={700} size="lg" variant="gradient" gradient={{ from: "blue", to: "cyan" }}>
      QuizAI
    </Text>
  </Group>

          {/* -------- DESKTOP NAV -------- */}
          <Group h="100%" gap={0} visibleFrom="sm">
            {/* Filter navigation items based on user authentication status */}
            {NAV_ITEMS.filter((item) => !item.auth || isLoggedIn).map((item) =>
              item.dropdown ? (
                <HoverCard
                  key={item.label}
                  width={600}
                  position="bottom"
                  radius="md"
                  shadow="md"
                  withinPortal
                >
                  <HoverCard.Target>
                    <Link to={item.href} className={classes.link}>
                      <Center inline>
                        <Box component="span" mr={5}>
                          {item.label}
                        </Box>
                        <IconChevronDown
                          size={16}
                          color={theme.colors.blue[6]}
                        />
                      </Center>
                    </Link>
                  </HoverCard.Target>

                  <HoverCard.Dropdown style={{ overflow: "hidden" }}>
                    <Group justify="space-between" px="md">
                      <Text fw={500}>{item.label}</Text>
                      <Anchor href="#" fz="xs">
                        View all
                      </Anchor>
                    </Group>

                    <Divider my="sm" />

                    <SimpleGrid cols={2} spacing={0}>
                      {links}
                    </SimpleGrid>

                    <div className={classes.dropdownFooter}>
                      <Group justify="space-between">
                        <div>
                          <Text fw={500} fz="sm">
                            Get started
                          </Text>
                          <Text size="xs" c="dimmed">
                            Their food sources have decreased.
                          </Text>
                        </div>
                        <Button variant="default">Get started</Button>
                      </Group>
                    </div>
                  </HoverCard.Dropdown>
                </HoverCard>
              ) : (
                <Link key={item.label} to={item.href} className={classes.link}>
                  {item.label}
                </Link>
              ),
            )}
          </Group>

          {/* -------- DESKTOP AUTH BUTTONS -------- */}
          <Group visibleFrom="sm">
            {isLoggedIn ? (
              <>
                <Button variant="default" onClick={() => navigate("/profile")}>
                  View Profile
                </Button>
                <Button color="red" onClick={handleLogout}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button variant="default" onClick={handleLogin}>
                  Log in
                </Button>
                <Button onClick={handleSignup}>Sign up</Button>
              </>
            )}
          </Group>

          {/* -------- MOBILE BURGER -------- */}
          <Burger
            opened={drawerOpened}
            onClick={toggleDrawer}
            hiddenFrom="sm"
            aria-label="Toggle navigation"
          />
        </Group>
      </header>

      {/* -------- MOBILE DRAWER -------- */}
      <Drawer
        opened={drawerOpened}
        onClose={closeDrawer}
        size="100%"
        padding="md"
        title="Navigation"
        hiddenFrom="sm"
        zIndex={1000000}
      >
        <ScrollArea h="calc(100vh - 80px)" mx="-md">
          <Divider my="sm" />
          <Box>
            {/* Mobile version of the navigation links */}
            {NAV_ITEMS.filter((item) => !item.auth || isLoggedIn).map((item) =>
              item.dropdown ? (
                <div key={item.label}>
                  <UnstyledButton
                    className={classes.link}
                    onClick={toggleLinks}
                    style={{ width: "100%" }}
                  >
                    <Group justify="space-between" w="100%">
                      <Box component="span" mr={5}>
                        {item.label}
                      </Box>
                      <IconChevronDown size={16} color={theme.colors.blue[6]} />
                    </Group>
                  </UnstyledButton>

                  <Collapse in={linksOpened}>{links}</Collapse>
                </div>
              ) : (
                <Link
                  key={item.label}
                  to={item.href}
                  className={classes.link}
                  onClick={closeDrawer}
                >
                  {item.label}
                </Link>
              ),
            )}
          </Box>
          <Divider my="sm" />

          {/* -------- MOBILE AUTH -------- */}
          <Group justify="center" grow pb="xl" px="md">
            {isLoggedIn ? (
              <>
                <Button
                  variant="default"
                  onClick={() => {
                    navigate("/profile");
                    closeDrawer();
                  }}
                >
                  View Profile
                </Button>
                <Button color="red" onClick={handleLogout}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button variant="default" onClick={handleLogin}>
                  Log in
                </Button>
                <Button onClick={handleLogin}>Sign up</Button>
              </>
            )}
          </Group>
        </ScrollArea>
      </Drawer>
    </Box>
  );
}
