import { api } from "@/lib/api";

// Turns { search: "ann", role: "", page: 2 } into "search=ann&page=2" (empty values are left out)
const toQuery = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, value);
  });
  return query.toString();
};

export const getUsers = () => api("/users");

// Admin: one page of users. Returns { data, page, limit, total, totalPages }.
// params: { search, role, status, page, limit }
export const getUsersPage = (params) => api(`/users?${toQuery(params)}`);

export const getEmployeeUsers = () => api("/users/employees");

export const getManagerUsers = () => api("/users/managers");

export const getUserById = (id) => api(`/users/${id}`);

export const createUser = (data) => api("/users", { method: "POST", body: data });

export const updateUser = (id, data) => api(`/users/${id}`, { method: "PUT", body: data });

// Admin: activate (true) or deactivate (false) an account
export const setUserStatus = (id, isActive) =>
  api(`/users/${id}/status`, { method: "PUT", body: { isActive } });

export const deleteUser = (id) => api(`/users/${id}`, { method: "DELETE" });