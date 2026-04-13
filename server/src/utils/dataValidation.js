/**
 * Validates whether a given string matches a basic email format.
 *
 * This function performs a lightweight syntactic validation using
 * a regular expression. It does NOT guarantee that the email exists
 * or is deliverable.
 *
 * @function isEmailFormat
 * @param {string} email - The email address to validate.
 * @returns {boolean} Returns `true` if the email matches a basic
 * email format; otherwise `false`.
 *
 * @example
 * isEmailFormat("test@example.com"); // true
 *
 * @example
 * isEmailFormat("invalid-email"); // false
 */
export const isEmailFormat = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};
