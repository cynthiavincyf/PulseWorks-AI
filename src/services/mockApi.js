import axios from "axios";

// One configured Axios instance for the mock API
const mockApi = axios.create({
  baseURL: "https://jsonplaceholder.typicode.com",
  timeout: 10000, // give up after 10 seconds
});

// Employees: GET /users
export const getEmployees = async () => {
  const response = await mockApi.get("/users");
  return response.data;
};

// Tasks: GET /todos (limited to 10 items)
export const getTasks = async () => {
  const response = await mockApi.get("/todos", { params: { _limit: 10 } });
  return response.data;
};

export default mockApi;