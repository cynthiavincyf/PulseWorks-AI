import mongoose from "mongoose";
import Employee from "../models/Employee.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Get all employees
export const getEmployees = async (req, res) => {
  try {
    res.json(await Employee.find());
  } catch (error) {
    console.error("Error fetching employees:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Get employee by ID
export const getEmployeeById = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return res.status(400).json({ error: "Invalid employee ID" });
  try {
    const employee = await Employee.findById(id);
    if (!employee) return res.status(404).json({ error: "Employee not found" });
    res.json(employee);
  } catch (error) {
    console.error("Error fetching employee:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Create a new employee
export const createEmployee = async (req, res) => {
  const { name, email } = req.body;
  try {
    const employee = await new Employee({ name, email }).save();
    res.status(201).json(employee);
  } catch (error) {
    if (error.code === 11000)
      return res.status(409).json({ error: "Email already exists" });
    if (error.name === "ValidationError")
      return res.status(400).json({ error: "Name and email are required" });
    console.error("Error creating employee:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Update an employee
export const updateEmployee = async (req, res) => {
  const { id } = req.params;
  const { name, email } = req.body;
  if (!isValidId(id)) return res.status(400).json({ error: "Invalid employee ID" });
  try {
    const employee = await Employee.findByIdAndUpdate(
      id,
      { name, email },
      { new: true, runValidators: true }
    );
    if (!employee) return res.status(404).json({ error: "Employee not found" });
    res.json(employee);
  } catch (error) {
    if (error.code === 11000)
      return res.status(409).json({ error: "Email already exists" });
    console.error("Error updating employee:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Delete an employee
export const deleteEmployee = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return res.status(400).json({ error: "Invalid employee ID" });
  try {
    const employee = await Employee.findByIdAndDelete(id);
    if (!employee) return res.status(404).json({ error: "Employee not found" });
    res.json(employee);
  } catch (error) {
    console.error("Error deleting employee:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};