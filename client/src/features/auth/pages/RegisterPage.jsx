import { useState } from "react";
import {
  Anchor,
  Button,
  Checkbox,
  Container,
  Group,
  Paper,
  PasswordInput,
  Text,
  TextInput,
  Title,
  Stack,
} from "@mantine/core";
import { useNavigate } from "react-router-dom";
import { useForm } from "@mantine/form";
import {
  isValidEmail,
  isValidPassword,
  isValidName,
} from "@/utils/validationFunction";
import { registerUser } from "../api";
import ShowNotification from "../../../components/ui/ShowNotification";
import ShowErrorNotification from "../../../components/ui/ShowErrorNotification";
import { useAuth } from "../../../app/providers/AuthContext";
import { useEffect } from "react";

/**
 * Register component provides a form for new users to create an account.
 * It includes validation for names, email matching, password strength, and role selection.
 * Upon successful registration, it redirects the user to the login page.
 */
export default function Register() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false); // Local state for submission loading

  // Access authentication context to check if user is already logged in
  const { user } = useAuth();

  useEffect(() => {
    if (user !== null) {
      ShowNotification({
        id: "login-success",
        title: "Welcome back",
        message: "You have successfully logged in.",
        type: "success",
      });

      navigate("/quiz");
    }
  }, [user]);

  // Initialize form with validation rules
  const form = useForm({
    initialValues: {
      firstname: "",
      lastname: "",
      email: "",
      password: "",
      confirm_email: "",
      confirm_password: "",
      agreeToTerms: false,
    },
    // Validation rules for each form field
    validate: {
      firstname: (value) => (isValidName(value) ? null : "Invalid first name"),
      lastname: (value) => (isValidName(value) ? null : "Invalid last name"),
      email: (value) => (isValidEmail(value) ? null : "Invalid email address"),
      password: (value) =>
        isValidPassword(value)
          ? null
          : "Password must be at least 8 characters long and contain at least one letter and one number",
      // Validate that confirmation email matches primary email
      confirm_email: (value) =>
        value === form.values.email
          ? isValidEmail(value)
            ? null
            : "Invalid email address"
          : "Email addresses do not match",
      // Validate that confirmation password matches primary password
      confirm_password: (value) =>
        value === form.values.password
          ? isValidPassword(value)
            ? null
            : "Password must be at least 8 characters long and contain at least one letter and one number"
          : "Passwords do not match",
      agreeToTerms: (value) =>
        value ? null : "You must agree to the terms and conditions",
    },
  });

  /**
   * Handles the registration form submission.
   * Performs final validation, strips UI-only fields, and invokes the API service.
   * @param {Object} values - The form values collected by Mantine useForm.
   * @returns {Promise<void>}
   */
  const handleRegister = async (values) => {
    setLoading(true);

    if (form.validate().hasErrors) {
      setLoading(false);
      return;
    }

    // Final validation check before API call
    try {
      // Destructure to remove fields not required by the backend API
      const { confirm_email, confirm_password, agreeToTerms, ...apiData } =
        values;
      await registerUser(apiData);

      ShowNotification({
        id: "register-success",
        title: "Success",
        message: "Account created successfully. Please login.",
        type: "success",
      });

      // Redirect to login so user can authenticate with new credentials
      navigate("/auth/login");
    } catch (errors) {
      // Display backend or network errors to the user
      ShowErrorNotification(errors);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container size={420} my={40}>
      <Title ta="center">Create an account</Title>

      <Text ta="center" mt={5}>
        Already have an account?{" "}
        <Anchor onClick={() => navigate("/auth/login")}>Login</Anchor>
      </Text>

      <Paper withBorder shadow="sm" p={22} mt={30} radius="md">
        {/* Form fields stacked vertically */}
        <Stack>
          {/* First and Last name side-by-side on larger screens */}
          <Group grow>
            <TextInput
              label="First Name"
              placeholder="Clayton"
              required
              {...form.getInputProps("firstname")}
            />
            <TextInput
              label="Last Name"
              placeholder="Ma"
              required
              {...form.getInputProps("lastname")}
            />
          </Group>

          {/* Email and Confirmation fields */}
          <TextInput
            label="Email"
            placeholder="you@example.com"
            required
            {...form.getInputProps("email")}
          />

          <TextInput
            label="Confirm your Email"
            placeholder="you@example.com"
            required
            {...form.getInputProps("confirm_email")}
          />

          {/* Password and Confirmation fields */}
          <PasswordInput
            label="Password"
            placeholder="Your password"
            {...form.getInputProps("password")}
            required
          />

          <PasswordInput
            label="Confirm Password"
            placeholder="Confirm your password"
            {...form.getInputProps("confirm_password")}
            required
          />

          {/* Legal Compliance: User must check this to enable registration */}
          <Checkbox
            label="I agree to the terms and conditions"
            required
            {...form.getInputProps("agreeToTerms")}
          />

          {/* Submit Button: Triggers Mantine's onSubmit which handles validation */}
          {/* The button is disabled if it is loading */}
          <Button
            fullWidth
            mt="md"
            radius="md"
            onClick={form.onSubmit((values) => handleRegister(values))}
            loading={loading}
            disabled={loading}
          >
            Register
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
}
