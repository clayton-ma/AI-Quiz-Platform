import ShowNotification from "./ShowNotification";

/**
 * A utility function to display Express Validator errors using Mantine notifications.
 *
 * @param {Object} params
 * @param {Array|string} params.errors - Array of Express Validator error objects, or a single error message.
 */
export default function ShowValidationError(errors) {
  console.log(errors);
  if (!errors) return;

  // Handle Express Validator error array format: [{ msg: "...", path: "..." }, ...]
  if (Array.isArray(errors) && errors.length > 0) {
    console.log(errors);
    errors.forEach((err, index) => {
      ShowNotification({
        id: `val-err-${err.path || index}-${Date.now()}`,
        title: err.path ? `Invalid input for ${err.path}` : "Validation Error",
        message: err.msg || "An error occurred during validation.",
        type: "error",
      });
    });
  }
  // Handle a simple string error message
  else if (typeof errors === "string") {
    console.log(errors);

    ShowNotification({
      id: `val-err-string-${Date.now()}`,
      title: "Error",
      message: errors,
      type: "error",
    });
  }
}

// let errorMessage = errors || "An error occurred";
// if (error.errors) {
//   errorMessage = error.response.data.errors
//     .map((err) => {
//       const path = err.path || "";
//       // Translate questions[i].content -> Question i+1
//       // Translate questions[i].options[j].content -> Question i+1, Option j+1
//       const translatedPath = path
//         .replace(
//           /questions\[(\d+)\]\.options\[(\d+)\]/,
//           (_, q, o) => `Question ${parseInt(q) + 1}, Option ${parseInt(o) + 1}`,
//         )
//         .replace(/questions\[(\d+)\]/, (_, q) => `Question ${parseInt(q) + 1}`);

//       return `${translatedPath}: ${err.msg}`;
//     })
//     .join("\n");
// }
