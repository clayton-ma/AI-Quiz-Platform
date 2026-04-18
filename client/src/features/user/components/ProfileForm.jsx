import { IconUser, IconMail } from "@tabler/icons-react";
import {
  Paper,
  TextInput,
  Stack,
  Group,
  Text,
  Divider,
  SimpleGrid,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import UserAvatar from "../../../components/ui/UserAvatar";
import { isValidName } from "../../../utils/validationFunction";
import { SaveButton, PasswordButton } from "../../../components/ui/Buttons";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../app/providers/AuthContext";
import { updateUser } from "../api";
import ShowNotification from "../../../components/ui/ShowNotification";

/**
 * ProfileForm component allows users to view and update their personal information.
 * It handles name updates and provides a link to the password change page.
 */
export default function ProfileForm() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  /**
   * Navigates user to the password change screen.
   */
  const handleChangePassword = () => {
    navigate("/auth/change-password");
  };

  /**
   * Handles the profile update submission.
   */
  const handleSave = async (value) => {
    setLoading(true);

    if (form.validate().hasErrors) {
      setLoading(false);
      return;
    }

    // Final validation check before API call
    try {
      const { firstname, lastname } = value;
      await updateUser({ firstname: firstname, lastname: lastname });

      ShowNotification({
        id: "update-success",
        title: "Success",
        message: "Account updated successfully.",
        type: "success",
      });
      refreshUser();

      navigate("/quiz");
    } catch (err) {
      ShowNotification({
        id: "update-error",
        title: "Update Failed",
        message: err.message || "An error occurred during update",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  // Initialize form with validation for names
  const form = useForm({
    initialValues: {
      firstname: user?.firstname || "",
      lastname: user?.lastname || "",
      email: user?.email || "",
    },
    validate: {
      firstname: (value) => (isValidName(value) ? null : "Invalid first name"),
      lastname: (value) => (isValidName(value) ? null : "Invalid last name"),
    },
  });

  // Update form values when user data is loaded from AuthContext
  useEffect(() => {
    if (user) {
      form.setValues({
        firstname: user.firstname || "",
        lastname: user.lastname || "",
        email: user.email || "",
        role: user.role || "",
      });
    }
  }, [user]);

  return (
    <Paper withBorder p="xl" radius="md" shadow="sm">
      <Stack gap="lg" align="stretch">
        <UserAvatar
          firstname={form.values.firstname}
          lastname={form.values.lastname}
        />

        <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="md">
          <TextInput
            label="First Name"
            placeholder="Your first name"
            leftSection={<IconUser size={16} />}
            {...form.getInputProps("firstname")}
          />

          <TextInput
            label="Last Name"
            placeholder="Your last name"
            {...form.getInputProps("lastname")}
          />
        </SimpleGrid>

        <TextInput
          label="Email Address"
          disabled
          leftSection={<IconMail size={16} />}
          {...form.getInputProps("email")}
        />
        <Text size="xs" c="dimmed" mt={-10}>
          Email address cannot be changed.
        </Text>

        <Divider w="100%" />

        <Group justify="end" w="100%">
          <SaveButton
            loading={loading}
            disabled={loading}
            onClick={form.onSubmit((values) => handleSave(values))}
          />
        </Group>
      </Stack>
    </Paper>
  );
}
