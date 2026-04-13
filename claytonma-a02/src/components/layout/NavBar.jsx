import { useEffect, useState } from "react";
import {
  IconBook,
  IconChartPie3,
  IconChevronDown,
  IconCode,
  IconCoin,
  IconFingerprint,
  IconNotification,
  IconFavicon,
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
import { logoutUser } from "../../features/auth/api";
import { useAuth } from "../../app/providers/AuthContext";

/* ---------------- MOCK DATA ---------------- */

// Mock data for the "Features" dropdown menu items
const mockdata = [
  {
    icon: IconCode,
    title: "Open source",
    description: "This Pokémon’s cry is very loud and distracting",
  },
  {
    icon: IconCoin,
    title: "Free for everyone",
    description: "The fluid of Smeargle’s tail secretions changes",
  },
  {
    icon: IconBook,
    title: "Documentation",
    description: "Yanma is capable of seeing 360 degrees without",
  },
  {
    icon: IconFingerprint,
    title: "Security",
    description: "The shell’s rounded shape and the grooves on its.",
  },
  {
    icon: IconChartPie3,
    title: "Analytics",
    description: "This Pokémon uses its flying ability to quickly chase",
  },
  {
    icon: IconNotification,
    title: "Notifications",
    description: "Combusken battles with the intensely hot flames it spews",
  },
];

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
  { label: "Features", href: "#", dropdown: true, auth: false },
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

  const [drawerOpened, { toggle: toggleDrawer, close: closeDrawer }] =
    useDisclosure(false);

  const [linksOpened, { toggle: toggleLinks }] = useDisclosure(false);

  // Determine if user is authenticated based on context
  const isLoggedIn = user !== null;

  // Navigation handlers
  const handleLogin = () => {
    navigate("/auth/login");
  };

  // Clears local storage and context state on logout
  const handleLogout = () => {
    logoutUser();
    clearUser();
    navigate("/");
  };

  const handleSignup = () => {
    navigate("/auth/register");
  };

  /* ---------------- DROPDOWN LINKS ---------------- */

  // Map mockdata to UnstyledButton components for the Features dropdown
  const links = mockdata.map((item) => (
    <UnstyledButton className={classes.subLink} key={item.title}>
      <Group wrap="nowrap" align="flex-start">
        <ThemeIcon size={34} variant="default" radius="md">
          <item.icon size={22} color={theme.colors.blue[6]} />
        </ThemeIcon>

        <div>
          <Text size="sm" fw={500}>
            {item.title}
          </Text>
          <Text size="xs" c="dimmed">
            {item.description}
          </Text>
        </div>
      </Group>
    </UnstyledButton>
  ));

  /* ---------------- UI ---------------- */

  return (
    <Box>
      <header className={classes.header}>
        <Group justify="space-between" h="100%">
          <IconFavicon size={30} />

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
