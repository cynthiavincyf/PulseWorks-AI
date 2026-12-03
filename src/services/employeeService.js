import { api } from "@/lib/api";
import mockApi from "./mockApi";

// Flip to false when the backend is ready
const USE_MOCK = true;

export const getEmployees = async () => {
  if (USE_MOCK) return (await mockApi.get("/users")).data;
  return api("/employees");
};
