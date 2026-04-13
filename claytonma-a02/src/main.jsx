import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@mantine/core/styles.css";
import { MantineProvider } from "@mantine/core";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";

import MainRoutes from "./app/routes.jsx";
import { Notifications } from "@mantine/notifications";
import { AuthProvider } from "./app/providers/AuthContext.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MantineProvider>
      <AuthProvider>
        <Notifications zIndex={1000} />
        <MainRoutes />
      </AuthProvider>
    </MantineProvider>
  </StrictMode>,
);
