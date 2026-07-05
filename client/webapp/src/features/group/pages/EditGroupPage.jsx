import React, { useEffect, useState } from "react";
import {
  TextInput,
  Button,
  Group,
  Stack,
  Title,
  Divider,
  Paper,
  Container,
  Text,
} from "@mantine/core";
import { IconTrash, IconDeviceFloppy, IconUserPlus } from "@tabler/icons-react";
import { useForm } from "@mantine/form";
import { fetchGroupById, updateGroup, deleteGroup } from "../api";
import { useNavigate, useParams } from "react-router";
import GroupUserCard from "../components/GroupUserCard";
import { isValidEmail } from "../../../utils/validationFunction";
import ShowNotification from "../../../components/ui/ShowNotification";
import ShowErrorNotification from "@/components/ui/ShowErrorNotification";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import ManageGroupMembers from "../components/ManageGroupMembers";
import DeleteGroup from "../components/DeleteGroup";
import PageTitle from "../../../components/ui/PageTitle";

/**
 * EditGroup component provides an interface for group administrators to
 * update group names, manage member roles (promote to admin), add new members by email,
 * and delete the group entirely.
 */
export default function EditGroup() {
  const { groupId } = useParams();
  const [loading, setLoading] = useState(true);
  const [membersToMerge, setMembersToMerge] = useState([]); // Tracks additions/role changes for API
  const [membersToDelete, setMembersToDelete] = useState([]); // Tracks removals for API
  const [deleteModalOpened, setDeleteModalOpened] = useState(false); // Controls danger zone modal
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

  // Load group data on component mount
  useEffect(() => {
    const initGroupDetails = async () => {
      try {
        setLoading(true);
        const response = await fetchGroupById(groupId);

        // get admins and members from response and set form values
        const admins = response.members
          .filter((m) => m.role === "admin")
          .map((m) => ({ ...m.user }));

        const members = response.members
          .filter((m) => m.role === "member")
          .map((m) => ({ ...m.user }));

        // Set form values with group name, admins, and members
        form.setValues({
          name: response.name,
          members: members,
          admins: admins,
        });
      } catch (errors) {
        navigate("/group");
        ShowErrorNotification(errors);
      } finally {
        setLoading(false);
      }
    };
    initGroupDetails();
  }, []);

  /**
   * Adds a new member to the local form state.
   * Validates email format and checks for duplicates before adding.
   */
  const handleAddMember = () => {
    const email = form.values.newEmail?.trim();
    if (!email) return;

    // Validate email format
    const validation = form.validateField("newEmail");
    if (validation.hasError) {
      return;
    }

    // Check for duplicates in both members and admins lists
    const isDuplicate =
      form.values.members.some(
        (m) => m.email.toLowerCase() === email.toLowerCase(),
      ) ||
      form.values.admins.some(
        (a) => a.email.toLowerCase() === email.toLowerCase(),
      );

    // If duplicate, show error notification and do not add to form
    if (isDuplicate) {
      ShowNotification({
        id: "duplicate-email",
        title: "Email already exists",
        message: "This user is already a member or admin of this group.",
        type: "error",
      });
      return;
    }
    if (membersToDelete.includes(email)) {
      // If the email was previously marked for deletion, unmark it and do not add to form (since they are still in the group until saved)
      setMembersToDelete(membersToDelete.filter((e) => e !== email));
    }

    // Add to membersToMerge for API
    setMembersToMerge([...membersToMerge, { email: email, role: "member" }]);
    // insert into form's members list
    form.insertListItem("members", { email, firstname: "", lastname: "" });
    form.setFieldValue("newEmail", "");
  };

  /**
   * Moves a user from the members list to the admins list locally.
   * @param {string} email - The email of the user to promote.
   */
  const handlePromoteToAdmin = (email) => {
    // Find the member in the members list
    const memberToPromote = form.values.members.find((m) => m.email === email);
    // If member not found (shouldn't happen), do nothing
    if (!memberToPromote) return;

    // Change role in membersToMerge to admin if they were just added as a member, then add them as an admin in membersToMerge
    const newMembers = form.values.members.filter((m) => m.email !== email);
    const filteredMerge = membersToMerge.filter(
      (m) => m.email.toLowerCase() !== email.toLowerCase(),
    );
    setMembersToMerge([...filteredMerge, { email: email, role: "admin" }]);
    form.setFieldValue("members", newMembers);
    form.insertListItem("admins", memberToPromote);
  };

  /**
   * Removes a user from the local lists and tracks them for deletion in the API call.
   * @param {string} email - User email
   * @param {boolean} isAdmin - Whether the user is currently in the admin list
   */
  const handleRemoveUser = (email, isAdmin) => {
    if (isAdmin) {
      // Prevent removing the last admin
      if (form.values.admins.length === 1) {
        ShowNotification({
          id: "last-admin",
          title: "Last Admin",
          message: "You must have at least one admin.",
          type: "error",
        });
        return;
      }

      // Remove from admins
      const newAdmins = form.values.admins.filter((a) => a.email !== email);
      form.setFieldValue("admins", newAdmins);
    } else {
      // Remove from members
      const newMembers = form.values.members.filter((m) => m.email !== email);
      form.setFieldValue("members", newMembers);
    }

    // Track deletion (for BOTH admins and members)
    setMembersToDelete((prev) => {
      if (prev.includes(email)) return prev; // prevent duplicates
      return [...prev, email];
    });
  };

  /**
   * Submits the changes to the backend.
   * @param {Object} values - Current form values.
   */
  const handleSave = async (values) => {
    setLoading(true);
    try {
      const groupDetails = {
        name: values.name,
        membersToMerge: membersToMerge,
        membersToDelete: membersToDelete,
      };
      // Call API to update group with new name, added/updated members, and removed members
      await updateGroup(groupId, groupDetails);
      ShowNotification({
        id: "group-updated",
        title: "Group Updated",
        message: "The group has been updated successfully.",
        type: "success",
      });
      // Reset form values
      setMembersToDelete([]);
      setMembersToMerge([]);
    } catch (errors) {
      ShowErrorNotification(errors);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Deletes the entire group after confirmation.
   */
  const handleDeleteGroup = async () => {
    setLoading(true);
    try {
      // Call API to delete group by ID, then navigate back to group list on success
      await deleteGroup(groupId);
      ShowNotification({
        id: "group-deleted",
        title: "Group Deleted",
        message: "The group has been successfully removed.",
        type: "success",
      });
      navigate("/group");
    } catch (errors) {
      ShowErrorNotification(errors);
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
          <PageTitle title="Edit Group Settings" backLink="/group">
            <Button
              leftSection={<IconDeviceFloppy size={18} />}
              type="submit"
              loading={loading}
              disabled={loading}
            >
              Save Changes
            </Button>
          </PageTitle>

          {/* General Settings */}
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
          <ManageGroupMembers
            newEmailProps={form.getInputProps("newEmail")}
            admins={form.values.admins}
            members={form.values.members}
            handleAddMember={handleAddMember}
            removeUser={handleRemoveUser}
            promoteToAdmin={handlePromoteToAdmin}
          />
        </Stack>

        <Divider
          my="xl"
          color="red"
          label="Danger Zone"
          labelPosition="center"
        />

        {/* Danger Zone */}
        <DeleteGroup
          setDeleteModalOpened={setDeleteModalOpened}
          loading={loading}
        />
      </form>
    </Container>
  );
}
