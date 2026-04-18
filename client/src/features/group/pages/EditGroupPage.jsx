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
import { fetchGroupById, updateGroup, deleteGroup } from "../api";
import { useNavigate, useParams } from "react-router";
import GroupUserCard from "../components/GroupUserCard";
import { isValidEmail } from "../../../utils/validationFunction";
import ShowNotification from "../../../components/ui/ShowNotification";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";

export default function EditGroup() {
  const { groupId } = useParams();
  const [loading, setLoading] = useState(true);
  const [membersToMerge, setMembersToMerge] = useState([]);
  const [membersToDelete, setMembersToDelete] = useState([]);
  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const navigate = useNavigate();

  // Initialize form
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
        setLoading(true);
        const response = await fetchGroupById(groupId);

        const admins = response.members
          .filter((m) => m.role === "admin")
          .map((m) => ({ ...m.user }));

        const members = response.members
          .filter((m) => m.role === "member")
          .map((m) => ({ ...m.user }));

        form.setValues({
          name: response.name,
          members: members,
          admins: admins,
        });
      } catch (errors) {
        navigate("/group");
        ShowNotification({
          id: "group-fetch-failed",
          title: "Group Fetch Failed",
          message: `An error occurred while fetching the group. ${error}`,
          type: "error",
        });
      } finally {
        setLoading(false);
      }
    };
    initGroupDetails();
  }, []);

  const handleAddMember = () => {
    const email = form.values.newEmail?.trim();
    if (!email) return;

    const validation = form.validateField("newEmail");
    if (validation.hasError) {
      ShowNotification({
        id: "invalid-email",
        title: "Invalid Email",
        message: "Please enter a valid email address.",
        type: "error",
      });
      return;
    }

    const isDuplicate =
      form.values.members.some(
        (m) => m.email.toLowerCase() === email.toLowerCase(),
      ) ||
      form.values.admins.some(
        (a) => a.email.toLowerCase() === email.toLowerCase(),
      );

    if (isDuplicate) {
      ShowNotification({
        id: "duplicate-email",
        title: "Email already exists",
        message: "This user is already a member or admin of this group.",
        type: "error",
      });
      return;
    }

    setMembersToMerge([...membersToMerge, { email: email, role: "member" }]);
    form.insertListItem("members", { email, firstname: "", lastname: "" });
    form.setFieldValue("newEmail", "");
  };

  const promoteToAdmin = (email) => {
    const memberToPromote = form.values.members.find((m) => m.email === email);
    if (!memberToPromote) return;

    const newMembers = form.values.members.filter((m) => m.email !== email);
    const filteredMerge = membersToMerge.filter(
      (m) => m.email.toLowerCase() !== email.toLowerCase(),
    );
    setMembersToMerge([...filteredMerge, { email: email, role: "admin" }]);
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
      setMembersToDelete([...membersToDelete, email]);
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
      const groupDetails = {
        name: values.name,
        membersToMerge: membersToMerge,
        membersToDelete: membersToDelete,
      };
      await updateGroup(groupId, groupDetails);
      ShowNotification({
        id: "group-updated",
        title: "Group Updated",
        message: "The group has been updated successfully.",
        type: "success",
      });
      setMembersToDelete([]);
      setMembersToMerge([]);
    } catch (errors) {
      ShowNotification({
        id: "group-update-failed",
        title: "Group Update Failed",
        message: `An error occurred while updating the group. ${error}`,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGroup = async () => {
    setLoading(true);
    try {
      await deleteGroup(groupId);
      ShowNotification({
        id: "group-deleted",
        title: "Group Deleted",
        message: "The group has been successfully removed.",
        type: "success",
      });
      navigate("/group");
    } catch (errors) {
      ShowNotification({
        id: "group-delete-failed",
        title: "Delete Failed",
        message: `Could not delete group. ${error}`,
        type: "error",
      });
      setLoading(false);
    }
  };

  return (
    <Container size="md" py="xl">
      <ConfirmDialog
        opened={deleteModalOpened}
        onClose={() => setDeleteModalOpened(false)}
        onConfirm={handleDeleteGroup}
        title="Delete Group"
        message="Are you sure you want to delete this group? This action cannot be undone and all group data will be lost."
        confirmLabel="Delete Group"
        loading={loading}
      />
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

        <Divider
          my="xl"
          color="red"
          label="Danger Zone"
          labelPosition="center"
        />

        <Paper
          withBorder
          p="md"
          radius="md"
          style={{ borderColor: "var(--mantine-color-red-outline)" }}
        >
          <Group justify="space-between">
            <div>
              <Text fw={500}>Delete Group</Text>
              <Text size="xs" c="dimmed">
                Once you delete a group, there is no going back. Please be
                certain.
              </Text>
            </div>
            <Button
              color="red"
              variant="light"
              leftSection={<IconTrash size={18} />}
              onClick={() => setDeleteModalOpened(true)}
              loading={loading}
            >
              Delete Group
            </Button>
          </Group>
        </Paper>
      </form>
    </Container>
  );
}
