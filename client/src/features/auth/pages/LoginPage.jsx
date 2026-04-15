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
} from "@mantine/core";
import classes from "./LoginPage.module.css";
import { useForm } from "@mantine/form";
import { isValidEmail, isValidPassword } from "@/utils/validationFunction";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { loginUser } from "../api";
import ShowNotification from "../../../components/ui/ShowNotification";
import { useAuth } from "../../../app/providers/AuthContext";

export default function Login() {
  let navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);

  const form = useForm({
    initialValues: {
      email: "",
      password: "",
      remember: false,
    },
    validate: {
      email: (value) => (isValidEmail(value) ? null : "Invalid email address"),
    },
  });

  const handleLogin = async (values) => {
    setLoading(true);
    if (form.validate()) {
      try {
        await loginUser(values);
        ShowNotification({
          id: "login-success",
          title: "Welcome back",
          message: "You have successfully logged in.",
          type: "success",
        });
        console.log("Logged in successfully");
        console.log(localStorage.getItem("jwt"));
        refreshUser();
        console.log("Refreshed user");
        navigate("/");
      } catch (err) {
        ShowNotification({
          id: "login-error",
          title: "Login Failed",
          message: err.message || "An error occurred during login",
          type: "error",
        });
      } finally {
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  };

  return (
    <Container size={420} my={40}>
      <Title ta="center" className={classes.title}>
        Welcome back!
      </Title>

      <Text className={classes.subtitle}>
        Do not have an account yet?{" "}
        <Anchor onClick={() => navigate("/auth/register")}>
          Create account
        </Anchor>
      </Text>

      <Paper withBorder shadow="sm" p={22} mt={30} radius="md">
        <TextInput
          label="Email"
          placeholder="you@mantine.dev"
          {...form.getInputProps("email")}
        />
        <PasswordInput
          label="Password"
          placeholder="Your password"
          {...form.getInputProps("password")}
        />
        <Group justify="space-between" mt="lg">
          <Checkbox label="Remember me" {...form.getInputProps("remember")} />
          <Anchor component="button" size="sm">
            Forgot password?
          </Anchor>
        </Group>

        <Button
          fullWidth
          mt="xl"
          radius="md"
          onClick={form.onSubmit((value) => handleLogin(value))}
          loading={loading}
          disabled={loading}
        >
          Log in
        </Button>
      </Paper>
    </Container>
  );
}
