import {
  Anchor,
  Button,
  Container,
  Paper,
  PasswordInput,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { isValidEmail, isValidPassword } from "@/utils/validationFunction";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { loginUser } from "../api";
import ShowNotification from "../../../components/ui/ShowNotification";
import { useAuth } from "../../../app/providers/AuthContext";
import ShowErrorNotification from "@/components/ui/ShowErrorNotification";

/**
 * Login component provides a form for existing users to authenticate.
 * It handles validation, API interaction, and redirects authenticated users.
 */
export default function Login() {
  const navigate = useNavigate();
  // Access authentication context to check user status and refresh data
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);

  // Redirect user if they are already logged in
  // This handles both initial mount and successful login state changes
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

  // Initialize form
  const form = useForm({
    initialValues: {
      email: "",
      password: "",
    },
    validate: {
      // Basic email format validation
      email: (value) => (isValidEmail(value) ? null : "Invalid email address"),
      // Ensure password is not empty before sending to API
      password: (value) => (value ? null : "Password is required"),
    },
  });

  /**
   * Handles the login form submission.
   * @param {Object} values - The form values (email, password).
   */
  const handleLogin = async (values) => {
    setLoading(true);
    if (form.validate().hasErrors) {
      setLoading(false);
      return;
    }
    try {
      // Attempt to authenticate with the backend
      await loginUser(values);

      // Update the global AuthContext with the new user data
      await refreshUser();
    } catch (errors) {
      // Display backend or network errors to the user
      ShowErrorNotification(errors);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container size={420} my={40}>
      <Title ta="center">Welcome back!</Title>
      <Text ta="center" mt={5}>
        Do not have an account yet?{" "}
        <Anchor onClick={() => navigate("/auth/register")}>
          Create account
        </Anchor>
      </Text>

      {/* Enter email and password */}
      <Paper withBorder shadow="sm" p={22} mt={30} radius="md">
        <TextInput
          label="Email"
          placeholder="clayton@te.dev"
          required
          {...form.getInputProps("email")}
        />
        <PasswordInput
          label="Password"
          placeholder="Your password"
          required
          {...form.getInputProps("password")}
        />

        {/* Login button */}
        <Button
          fullWidth
          mt="xl"
          radius="md"
          onClick={form.onSubmit(handleLogin)}
          loading={loading}
          disabled={loading}
        >
          Log in
        </Button>
      </Paper>
    </Container>
  );
}
