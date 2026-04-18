import ShowNotification from "./ShowNotification";

/**
 * A utility function to display Express Validator errors using Mantine notifications.
 *
 * @param {Object} params
 * @param {Array|string} params.errors - Array of Express Validator error objects, or a single error message.
 */
export default function ShowErrorNotification(errors) {
  if (!errors) return;

  const { message, cause } = errors;

  // Handle single error message without a cause array
  if (!cause) {
    ShowNotification({
      id: `val-err-single-${Date.now()}`,
      title: message,
      message: message,
      type: "error",
    });
    return;
  }

  // Handle Express Validator error array format: [{ msg: "...", path: "..." }, ...]
  if (Array.isArray(cause) && cause.length > 0) {
    const errorMessage = cause
      .map((err) => {
        const translatedPath =
          err.path
            .replace(
              /questions\[(\d+)\]\.options\[(\d+)\]/,
              (_, q, o) =>
                `Question ${parseInt(q) + 1}, Option ${parseInt(o) + 1}`,
            )
            .replace(
              /questions\[(\d+)\]/,
              (_, q) => `Question ${parseInt(q) + 1}`,
            ) || "";

        return `${translatedPath}: ${err.msg}`;
      })
      .join("\n");

    ShowNotification({
      id: `val-err-list-${Date.now()}`,
      title: "Validation Error",
      message: errorMessage,
      type: "error",
    });
  }
}
