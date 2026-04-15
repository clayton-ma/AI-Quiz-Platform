import { IconUser, IconMail, IconId } from "@tabler/icons-react";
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

export default function ProfileForm() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleChangePassword = () => {
    navigate("/auth/change-password");
  };

  const handleSave = async (value) => {
    setLoading(true);

    // Final validation check before API call
    if (form.validate()) {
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

        // Redirect to login so user can authenticate with new credentials
        navigate("/");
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
    } else {
      setLoading(false);
    }
  };

  const form = useForm({
    initialValues: {
      firstname: user?.firstname || "",
      lastname: user?.lastname || "",
      email: user?.email || "",
      role: user?.role || "",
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
          placeholder="your@email.com"
          disabled="True"
          leftSection={<IconMail size={16} />}
          {...form.getInputProps("email")}
        />

        <Stack gap={4}>
          <Text size="sm" fw={500}>
            Role
          </Text>
          <Group gap="xs">
            <IconId size={16} color="gray" />
            <Text size="sm" c="dimmed" style={{ textTransform: "capitalize" }}>
              {form.values.role || "N/A"}
            </Text>
          </Group>
        </Stack>

        <Divider w="100%" />

        <Group justify="end" w="100%">
          <PasswordButton
            label="Change Password"
            onClick={handleChangePassword}
          />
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
