import { useEffect } from "react";
import ShowNotification from "./ShowNotification";

/**
 * A utility component to display Express Validator errors using Mantine notifications.
 *
 * @param {Object} props
 * @param {Array|string} props.errors - Array of Express Validator error objects, or a single error message.
 */
export default function ValidationError({ errors }) {
  useEffect(() => {
    if (!errors) return;

    // Handle Express Validator error array format: [{ msg: "...", path: "..." }, ...]
    if (Array.isArray(errors) && errors.length > 0) {
      errors.forEach((err, index) => {
        ShowNotification({
          id: `val-err-${err.path || index}-${Date.now()}`,
          title: err.path
            ? `Invalid input for ${err.path}`
            : "Validation Error",
          message: err.msg || "An error occurred during validation.",
          type: "error",
        });
      });
    }
    // Handle a simple string error message
    else if (typeof errors === "string") {
      ShowNotification({
        id: `val-err-string-${Date.now()}`,
        title: "Error",
        message: errors,
        type: "error",
      });
    }
  }, [errors]);

  return null; // Component does not render any visible UI
}
