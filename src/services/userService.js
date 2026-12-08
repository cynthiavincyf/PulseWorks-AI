import { api } from "@/lib/api";

export const getUsers = () => api("/users");

export const getEmployeeUsers = () => api("/users/employees");

export const getUserById = (id) => api(`/users/${id}`);

export const createUser = (data) => api("/users", { method: "POST", body: data });

export const updateUser = (id, data) => api(`/users/${id}`, { method: "PUT", body: data });

export const deleteUser = (id) => api(`/users/${id}`, { method: "DELETE" });
