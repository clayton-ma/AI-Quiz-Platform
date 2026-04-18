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
    const error = await response.json();
    throw new Error(error.errors || "Failed to fetch groups");
  }
  const groups = await response.json();
  const linkHeader = response.headers.get("Link") || "";
  return { groups, linkHeader };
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
    const error = await response.json();
    throw new Error(error.errors || "Failed to fetch group");
  }
  return await response.json();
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
    const error = await response.json();
    throw new Error(error.errors || "Failed to create group");
  }
  return await response.json();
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
    const error = await response.json();
    throw new Error(error.errors || "Failed to update group");
  }

  return await response.json();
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
    const error = await response.json();
    throw new Error(error.errors || "Failed to delete group");
  }
};

// /**
//  * Adds a user as a member to a group.
//  * @async
//  * @param {string|number} groupId - The target group ID.
//  * @param {string|number} userId - The ID of the user to add.
//  * @returns {Promise<Object>} The updated membership/group data.
//  */
// export const addMember = async (groupId, userId) => {
//   const response = await fetch(`${API_BASE_URL}/group/${groupId}/member`, {
//     method: "POST",
//     headers: {
//       ...getAuthHeader(),
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify({ userId }),
//   });
//   if (!response.ok) {
//     const error = await response.json();
//     throw new Error(error.errors || "Failed to add member");
//   }
//   return await response.json();
// };

// /**
//  * Removes a member from a group.
//  * @async
//  * @param {string|number} groupId - The target group ID.
//  * @param {string|number} userId - The ID of the user to remove.
//  */
// export const removeMember = async (groupId, userId) => {
//   const response = await fetch(
//     `${API_BASE_URL}/group/${groupId}/member/${userId}`,
//     {
//       method: "DELETE",
//       headers: getAuthHeader(),
//     },
//   );
//   if (!response.ok) {
//     const error = await response.json();
//     throw new Error(error.errors || "Failed to remove member");
//   }
// };

// /**
//  * Promotes a member to an admin role within a group.
//  * @async
//  * @param {string|number} groupId - The target group ID.
//  * @param {string|number} userId - The ID of the user to promote.
//  * @returns {Promise<Object>} The updated group/admin data.
//  */
// export const addAdmin = async (groupId, userId) => {
//   const response = await fetch(`${API_BASE_URL}/group/${groupId}/admin`, {
//     method: "POST",
//     headers: {
//       ...getAuthHeader(),
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify({ userId }),
//   });
//   if (!response.ok) {
//     const error = await response.json();
//     throw new Error(error.errors || "Failed to add admin");
//   }
//   return await response.json();
// };

// /**
//  * Removes admin privileges from a user in a group.
//  * @async
//  * @param {string|number} groupId - The target group ID.
//  * @param {string|number} userId - The ID of the user to demote.
//  */
// export const removeAdmin = async (groupId, userId) => {
//   const response = await fetch(
//     `${API_BASE_URL}/group/${groupId}/admin/${userId}`,
//     {
//       method: "DELETE",
//       headers: getAuthHeader(),
//     },
//   );
//   if (!response.ok) {
//     const error = await response.json();
//     throw new Error(error.errors || "Failed to remove admin");
//   }
// };
