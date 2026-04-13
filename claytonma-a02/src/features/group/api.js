import { getAuthHeader, API_BASE_URL } from "../../services/authHeader";

export const fetchGroups = async () => {
  const response = await fetch(`${API_BASE_URL}/group`, {
    headers: getAuthHeader(),
  });
  if (!response.ok) throw new Error("Failed to fetch groups");
  return await response.json();
};

export const fetchGroupById = async (groupId) => {
  const response = await fetch(`${API_BASE_URL}/group/${groupId}`, {
    headers: getAuthHeader(),
  });
  if (!response.ok) throw new Error("Failed to fetch group");
  return await response.json();
};

export const createGroup = async (groupData) => {
  const response = await fetch(`${API_BASE_URL}/group`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify(groupData),
  });
  if (!response.ok) throw new Error("Failed to create group");
  return await response.json();
};

export const updateGroup = async (groupId, groupData) => {
  const response = await fetch(`${API_BASE_URL}/group/${groupId}`, {
    method: "PUT",
    headers: getAuthHeader(),
    body: JSON.stringify(groupData),
  });
  if (!response.ok) throw new Error("Failed to update group");
  return await response.json();
};

export const deleteGroup = async (groupId) => {
  const response = await fetch(`${API_BASE_URL}/group/${groupId}`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });
  if (!response.ok) throw new Error("Failed to delete group");
};

export const addMember = async (groupId, userId) => {
  const response = await fetch(`${API_BASE_URL}/group/${groupId}/member`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify({ userId }),
  });
  if (!response.ok) throw new Error("Failed to add member");
  return await response.json();
};

export const removeMember = async (groupId, userId) => {
  const response = await fetch(
    `${API_BASE_URL}/group/${groupId}/member/${userId}`,
    {
      method: "DELETE",
      headers: getAuthHeader(),
    },
  );
  if (!response.ok) throw new Error("Failed to remove member");
};

export const addAdmin = async (groupId, userId) => {
  const response = await fetch(`${API_BASE_URL}/group/${groupId}/admin`, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify({ userId }),
  });
  if (!response.ok) throw new Error("Failed to add admin");
  return await response.json();
};

export const removeAdmin = async (groupId, userId) => {
  const response = await fetch(
    `${API_BASE_URL}/group/${groupId}/admin/${userId}`,
    {
      method: "DELETE",
      headers: getAuthHeader(),
    },
  );
  if (!response.ok) throw new Error("Failed to remove admin");
};
