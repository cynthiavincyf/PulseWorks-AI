export const employees = ["Employee 1", "Employee 2", "Employee 3"];

export let mockTasks = [
  { id: 1, title: "Design onboarding flow", description: "Plan the first-time user steps.", assignedEmployee: "Employee 1", priority: "High", dueDate: "2026-12-02", status: "In Progress" },
  { id: 2, title: "Prepare Q4 project report", description: "Collect numbers and write the summary.", assignedEmployee: "Employee 2", priority: "Medium", dueDate: "2026-12-05", status: "Pending" },
  { id: 3, title: "Review security checklist", description: "Go through every item and mark issues.", assignedEmployee: "Employee 3", priority: "High", dueDate: "2026-11-30", status: "In Progress" },
  { id: 4, title: "Update team documentation", description: "Refresh the setup guide.", assignedEmployee: "Employee 1", priority: "Low", dueDate: "2026-12-10", status: "Pending" },
  { id: 5, title: "Client feedback summary", description: "Summarize feedback from last week.", assignedEmployee: "Employee 2", priority: "Medium", dueDate: "2026-11-25", status: "Completed" },
  { id: 6, title: "Set up activity logs", description: "Log user actions for the audit page.", assignedEmployee: "Employee 3", priority: "Low", dueDate: "2026-11-22", status: "Completed" },
];

export const setMockTasks = (tasks) => {
  mockTasks = tasks;
};
