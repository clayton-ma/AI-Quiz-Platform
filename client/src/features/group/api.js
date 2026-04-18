import { getAuthHeader, API_BASE_URL } from "../../services/authHeader";

/**
 * Fetches all groups available to the current user.
 * @async
 * @returns {Promise<Array>} A promise that resolves to the list of groups.
 */
export const fetchGroups = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.page) query.append("page", params.page);
  if (params.limit) query.append("limit", params.limit);
  if (params.search) query.append("search", params.search);
  if (params.role) query.append("role", params.role);
  if (params.sort) query.append("sort", params.sort);

  const response = await fetch(`${API_BASE_URL}/group?${query.toString()}`, {
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch groups");
  }
  const { data } = await response.json();
  const linkHeader = response.headers.get("Link") || "";
  return { data, linkHeader };
};

/**
 * Fetches details for a specific group by its ID.
 * @async
 * @param {string|number} groupId - The unique identifier of the group.
 * @returns {Promise<Object>} The group data.
 */
export const fetchGroupById = async (groupId) => {
  const response = await fetch(`${API_BASE_URL}/group/${groupId}`, {
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to fetch group");
  }
  const { data } = await response.json();
  return data;
};

/**
 * Creates a new group.
 * @async
 * @param {Object} groupData - The data for the new group (e.g., name, description).
 * @returns {Promise<Object>} The created group object.
 */
export const createGroup = async (groupData) => {
  const response = await fetch(`${API_BASE_URL}/group`, {
    method: "POST",
    headers: {
      ...getAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(groupData),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to create group");
  }
  const { data } = await response.json();
  return data;
};

/**
 * Updates an existing group's information.
 * @async
 * @param {string|number} groupId - The ID of the group to update.
 * @param {Object} groupData - The updated data fields.
 * @returns {Promise<Object>} The updated group object.
 */
export const updateGroup = async (groupId, groupData) => {
  const response = await fetch(`${API_BASE_URL}/group/${groupId}`, {
    method: "PUT",
    headers: {
      ...getAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(groupData),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to update group");
  }

  const { data } = await response.json();
  return data;
};

/**
 * Deletes a group.
 * @async
 * @param {string|number} groupId - The ID of the group to delete.
 */
export const deleteGroup = async (groupId) => {
  const response = await fetch(`${API_BASE_URL}/group/${groupId}`, {
    method: "DELETE",
    headers: getAuthHeader(),
  });
  if (!response.ok) {
    const errors = await response.json();
    throw new Error(errors.errors || "Failed to delete group");
  }
};
