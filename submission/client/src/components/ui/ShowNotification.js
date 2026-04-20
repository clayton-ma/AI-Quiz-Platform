import { notifications } from "@mantine/notifications";

/**
 * Displays a Mantine notification with predefined styling based on type.
 *
 * @param {Object} params - The notification parameters.
 * @param {string} params.id - Unique identifier for the notification.
 * @param {string} params.title - The title text of the notification.
 * @param {string} params.message - The body text of the notification.
 * @param {"error" | "success" | "info"} params.type - The type of notification which determines the color.
 */
export default function ShowNotification({ id, title, message, type }) {
  notifications.show({
    id: id,
    title: title,
    message: message,
    color: type == "error" ? "red" : type == "success" ? "green" : "blue",
    position: "top-center",
  });
}
