import React, { useEffect, useState } from "react";
import {
  TextInput,
  Button,
  Group,
  ActionIcon,
  Stack,
  Title,
  Card,
  Divider,
  Paper,
  Container,
  Badge,
  Avatar,
  Text,
  ActionIcon as MantineActionIcon,
} from "@mantine/core";
import {
  IconTrash,
  IconPlus,
  IconDeviceFloppy,
  IconUserPlus,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useForm } from "@mantine/form";
import { fetchGroupById, updateGroup } from "../api";
import { useNavigate, useParams } from "react-router";
import GroupUserCard from "../components/GroupUserCard";
import { isValidEmail } from "../../../utils/validationFunction";
import ShowNotification from "../../../components/ui/ShowNotification";

export default function EditGroup() {
  const { groupId } = useParams();
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const form = useForm({
    initialValues: {
      name: "",
      admins: [],
      members: [],
      newEmail: "",
    },
    validate: {
      newEmail: (value) =>
        value && !isValidEmail(value) ? "Invalid email" : null,
    },
  });

  useEffect(() => {
    const initGroupDetails = async () => {
      try {
        const {
          name: fetchedName,
          members: fetchedMembers,
          admins: fetchedAdmins,
        } = await fetchGroupById(groupId);
        if (fetchedName && fetchedMembers && fetchedAdmins) {
          form.setValues({
            name: fetchedName,
            members: fetchedMembers,
            admins: fetchedAdmins,
          });
        }
      } catch (error) {
        navigate("/group");
        showNotification({
          id: "group-fetch-failed",
          title: "Group Fetch Failed",
          message: `An error occurred while fetching the group. ${error}`,
          type: "error",
        });
      }
    };
    initGroupDetails();
    setLoading(false);
  }, []);

  const handleAddMember = () => {
    const email = form.values.newEmail;
    form.validate();
    const validation = form.validateField("newEmail");
    if (validation.hasError) {
      ShowNotification({
        id: "invalid-email",
        title: "Invalid Email",
        message: "Please enter a valid email address.",
        type: "error",
      });
      return;
    } else if (
      email &&
      !form.values.members.some((m) => m.email === email) &&
      !form.values.admins.some((a) => a.email === email)
    ) {
      form.insertListItem("members", { email });
      form.setFieldValue("newEmail", "");
    } else {
      ShowNotification({
        id: "duplicate-email",
        title: "Email already exists",
        message: "This user is already a member or admin of this group.",
        type: "error",
      });
    }
  };

  const promoteToAdmin = (email) => {
    const memberToPromote = form.values.members.find((m) => m.email === email);
    if (!memberToPromote) return;

    const newMembers = form.values.members.filter((m) => m.email !== email);
    form.setFieldValue("members", newMembers);
    form.insertListItem("admins", memberToPromote);
  };

  const removeUser = (email, isAdmin) => {
    if (isAdmin) {
      if (form.values.admins.length === 1) {
        ShowNotification({
          id: "last-admin",
          title: "Last Admin",
          message: "You must have at least one admin.",
          type: "error",
        });
        return;
      }
      const newAdmins = form.values.admins.filter((a) => a.email !== email);
      form.setFieldValue("admins", newAdmins);
    } else {
      const newMembers = form.values.members.filter((m) => m.email !== email);
      form.setFieldValue("members", newMembers);
    }
  };

  const handleSave = async (values) => {
    setLoading(true);
    try {
      const payload = {
        name: values.name,
        admins: values.admins.map((a) => a.email),
        members: values.members.map((m) => m.email),
      };
      await updateGroup(groupId, payload);
      ShowNotification({
        id: "group-updated",
        title: "Group Updated",
        message: "The group has been updated successfully.",
        type: "success",
      });
      setLoading(false);
    } catch (error) {
      ShowNotification({
        id: "group-update-failed",
        title: "Group Update Failed",
        message: `An error occurred while updating the group. ${error}`,
        type: "error",
      });
      setLoading(false);
    }
  };

  return (
    <Container size="md" py="xl">
      <form onSubmit={form.onSubmit(handleSave)}>
        <Stack gap="xl">
          <Group justify="space-between">
            <Title order={2}>Edit Group Settings</Title>
            <Button
              leftSection={<IconDeviceFloppy size={18} />}
              type="submit"
              loading={loading}
              disabled={loading}
            >
              Save Changes
            </Button>
          </Group>

          {/* Group Info Section */}
          <Paper withBorder p="md" radius="md">
            <Stack gap="sm">
              <Title order={4}>General Information</Title>
              <TextInput
                label="Group Name"
                placeholder="Enter group name"
                {...form.getInputProps("name")}
                required
              />
            </Stack>
          </Paper>

          <Divider label="Manage Members" labelPosition="center" />

          {/* Add Member Input */}
          <Paper withBorder p="md" radius="md">
            <Group align="flex-end">
              <TextInput
                label="Add Member by Email"
                placeholder="example@email.com"
                style={{ flex: 1 }}
                {...form.getInputProps("newEmail")}
              />
              <Button
                leftSection={<IconUserPlus size={18} />}
                onClick={handleAddMember}
              >
                Add
              </Button>
            </Group>
          </Paper>

          {/* User Lists */}
          <Stack gap="md">
            <Title order={5}>Admins ({form.values.admins.length})</Title>
            {form.values.admins.map((admin) => (
              <GroupUserCard
                key={admin.email}
                role="admin"
                email={admin.email}
                firstname={admin.firstname}
                lastname={admin.lastname}
                removeUser={removeUser}
                canRemove={true}
              />
            ))}

            <Title order={5} mt="md">
              Members ({form.values.members.length})
            </Title>
            {form.values.members.length === 0 && (
              <Text c="dimmed" size="sm">
                No members yet.
              </Text>
            )}
            {form.values.members.map((member) => (
              <GroupUserCard
                key={member.email}
                role="member"
                email={member.email}
                firstname={member.firstname}
                lastname={member.lastname}
                removeUser={removeUser}
                promoteToAdmin={promoteToAdmin}
                canRemove={true}
              />
            ))}
          </Stack>
        </Stack>
      </form>
    </Container>
  );
}
