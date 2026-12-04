import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Sparkles, CalendarDays, ArrowUpRight, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getEmployees } from "@/services/taskService";
import { initialsOf, formatDate, daysLeft } from "@/lib/formatters";

const priorities = [
  { value: "Low", dot: "bg-[#A69B93]" },
  { value: "Medium", dot: "bg-[#C9892B]" },
  { value: "High", dot: "bg-[#7B1D20]" },
];

const statuses = ["Pending", "In Progress", "Completed"];

const progressByStatus = { Pending: 12, "In Progress": 55, Completed: 100 };

const isObjectId = (v) => /^[a-f\d]{24}$/i.test(v);

// Treats an unselected radio group (null/undefined) as an empty string,
// then checks the value is one of the allowed options.
const choice = (options, message) =>
  z.preprocess(
    (v) => v ?? "",
    z.string().min(1, message).refine((v) => options.includes(v), message)
  );

// "Due date cannot be in the past" only applies when creating a task,
// so older tasks can still be edited.
const buildSchema = (mode) =>
  z.object({
    taskTitle: z
      .string()
      .trim()
      .min(1, "Task title is required")
      .min(3, "Task title must be at least 3 characters")
      .max(100, "Task title must be 100 characters or fewer"),

    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(500, "Description must be 500 characters or fewer"),

    // Employees come from the database, so we check for a valid user ID
    assignedEmployee: z.preprocess(
      (v) => v ?? "",
      z.string().min(1, "Please select an employee").refine(isObjectId, "Please select an employee")
    ),

    priority: choice(
      priorities.map((p) => p.value),
      "Please select a priority (Low, Medium or High)"
    ),

    dueDate: z
      .string()
      .min(1, "Please select a due date")
      .refine((v) => !Number.isNaN(Date.parse(v)), "Please enter a valid date")
      .refine((v) => {
        if (mode !== "create") return true;
        const due = new Date(`${v}T00:00:00`);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return due >= today;
      }, "Due date cannot be in the past"),

    taskStatus: choice(statuses, "Please select a task status"),
  });

/**
 * Props:
 *  - mode:     "create" | "edit"
 *  - task:     existing task (edit mode)
 *  - onSubmit: async (taskData) => void   (call your service here, throw on error)
 *  - onDone:   called after a successful save (navigate away here)
 *  - onCancel: optional, shows a Cancel button
 */
export default function TaskForm({ mode = "create", task, onSubmit, onDone, onCancel }) {
  const [filed, setFiled] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [employees, setEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(true);
  const [employeesError, setEmployeesError] = useState("");
  const schema = useMemo(() => buildSchema(mode), [mode]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      taskTitle: task?.title ?? "",
      description: task?.description ?? "",
      assignedEmployee: task?.assignedEmployeeId ?? "",
      priority: task?.priority ?? "",
      dueDate: task?.dueDate ?? "",
      taskStatus: task?.status ?? "Pending",
    },
  });

  // Load the employees (users) from the database
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const users = await getEmployees();
        if (cancelled) return;
        setEmployees(
          users.map((u) => ({ value: u.id, name: u.name, initials: initialsOf(u.name) }))
        );
      } catch (err) {
        if (!cancelled) setEmployeesError(err.message || "Could not load employees.");
      } finally {
        if (!cancelled) setEmployeesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const values = watch();
  const progress = progressByStatus[values.taskStatus] ?? 12;
  const employee = employees.find((e) => e.value === values.assignedEmployee);

  const submit = async (data) => {
    setSubmitError("");
    try {
      await onSubmit({
        title: data.taskTitle,
        description: data.description,
        assignedEmployeeId: data.assignedEmployee, // the user's database ID
        priority: data.priority,
        dueDate: data.dueDate,
        status: data.taskStatus,
      });
      setFiled(true);
      setTimeout(() => onDone?.(), 900);
    } catch (err) {
      setSubmitError(err.message || "Could not save the task. Please try again.");
    }
  };

  const fieldClass =
    "h-12 rounded-md border-[#DED4CB] bg-white text-[#292323] placeholder:text-[#A69B93] focus-visible:ring-2 focus-visible:ring-[#7B1D20]";
  const labelClass = "text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]";
  const errorClass = "text-xs text-red-700";
  const chipBase =
    "flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#DED4CB] bg-white px-4 py-3 text-sm text-[#443532] transition hover:border-[#7B1D20] peer-checked:border-[#7B1D20] peer-checked:bg-[#7B1D20] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#7B1D20] peer-focus-visible:ring-offset-2";

  return (
    <div className="grid gap-8 lg:grid-cols-5">
      {/* LIVE PREVIEW */}
      <aside className="order-2 lg:order-1 lg:col-span-2">
        <div className="relative overflow-hidden bg-[#7B1D20] p-6 text-[#FAF8F5] sm:p-8 lg:sticky lg:top-24">
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[#8E3032]/40" />

          <div className="relative z-10 mb-6 flex items-center gap-2 text-[#E8C8B9]">
            <Sparkles size={16} />
            <p className="text-[10px] uppercase tracking-[0.25em]">Live preview</p>
          </div>

          <div
            className={`relative z-10 bg-[#F0EBE5] text-[#292323] shadow-[8px_8px_0px_rgba(0,0,0,0.18)] transition duration-500 ${
              filed ? "rotate-0" : "-rotate-2 hover:rotate-0"
            }`}
          >
            <div className="p-6 pb-5">
              <div className="flex items-start justify-between gap-4">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#9A7770]">
                  Task / {mode === "edit" ? "Edit" : "New"}
                </p>
                {values.priority && (
                  <span
                    className={`-rotate-6 border-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                      values.priority === "High"
                        ? "border-[#7B1D20] text-[#7B1D20]"
                        : values.priority === "Medium"
                        ? "border-[#C9892B] text-[#C9892B]"
                        : "border-[#A69B93] text-[#A69B93]"
                    }`}
                  >
                    {values.priority}
                  </span>
                )}
              </div>

              <h3
                className={`mt-4 break-words font-serif text-3xl leading-tight tracking-tight ${
                  values.taskTitle ? "" : "italic text-[#B9AAA3]"
                }`}
              >
                {values.taskTitle || "Your task title"}
              </h3>

              <p
                className={`mt-3 line-clamp-3 text-xs leading-6 ${
                  values.description ? "text-[#746967]" : "text-[#B9AAA3]"
                }`}
              >
                {values.description || "A short description will appear here as you type."}
              </p>
            </div>

            <div className="relative">
              <div className="mx-6 border-t-2 border-dashed border-[#CFC2B9]" />
              <div className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#7B1D20]" />
              <div className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#7B1D20]" />
            </div>

            <div className="p-6 pt-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-semibold ${
                      employee
                        ? "bg-[#7B1D20] text-white"
                        : "border border-dashed border-[#B9AAA3] text-[#B9AAA3]"
                    }`}
                  >
                    {employee ? employee.initials : "?"}
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.18em] text-[#9A7770]">Assigned to</p>
                    <p className="text-xs font-medium">{employee ? employee.name : "Unassigned"}</p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="flex items-center justify-end gap-1 text-[9px] uppercase tracking-[0.18em] text-[#9A7770]">
                    <CalendarDays size={11} /> Due
                  </p>
                  <p className="text-xs font-medium">{formatDate(values.dueDate) || "No date"}</p>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#746967]">
                  <span>{values.taskStatus || "Pending"}</span>
                  <span>{daysLeft(values.dueDate) || `${progress}%`}</span>
                </div>
                <div className="mt-2 h-1.5 w-full bg-[#DED4CB]">
                  <div
                    className="h-full bg-[#7B1D20] transition-all duration-700"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* SAVED STAMP */}
            <div
              className={`pointer-events-none absolute inset-0 flex items-center justify-center bg-[#F0EBE5]/70 transition duration-500 ${
                filed ? "opacity-100" : "opacity-0"
              }`}
            >
              <div
                className={`-rotate-12 border-4 border-[#7B1D20] px-6 py-2 font-serif text-3xl italic text-[#7B1D20] transition duration-500 ${
                  filed ? "scale-100" : "scale-150"
                }`}
              >
                {mode === "edit" ? "Saved ✓" : "Filed ✓"}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* FORM */}
      <form
        noValidate
        onSubmit={handleSubmit(submit)}
        className="order-1 grid grid-cols-1 gap-x-6 gap-y-8 border border-[#CFC2B9] bg-[#FAF8F5] p-6 sm:grid-cols-2 sm:p-8 lg:order-2 lg:col-span-3"
      >
        {/* 01 TASK TITLE */}
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="taskTitle" className={labelClass}>01 / Task title</Label>
          <Input id="taskTitle" placeholder="What needs to get done?" {...register("taskTitle")} className={fieldClass} />
          {errors.taskTitle && <p className={errorClass}>{errors.taskTitle.message}</p>}
        </div>

        {/* 02 DESCRIPTION */}
        <div className="space-y-2 sm:col-span-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="description" className={labelClass}>02 / Description</Label>
            <span className="text-[10px] tracking-widest text-[#A69B93]">
              {values.description?.length || 0} chars
            </span>
          </div>
          <textarea
            id="description"
            placeholder="Describe the task..."
            {...register("description")}
            className="min-h-32 w-full resize-y rounded-md border border-[#DED4CB] bg-white p-3 text-sm text-[#292323] outline-none transition placeholder:text-[#A69B93] focus:ring-2 focus:ring-[#7B1D20]"
          />
          {errors.description && <p className={errorClass}>{errors.description.message}</p>}
        </div>

        {/* 03 ASSIGNED EMPLOYEE (loaded from the database) */}
        <div className="space-y-3 sm:col-span-2">
          <Label className={labelClass}>03 / Assigned employee</Label>

          {employeesLoading && (
            <p className="flex items-center gap-2 text-sm text-[#776D68]">
              <Loader2 size={16} className="animate-spin text-[#7B1D20]" />
              Loading employees...
            </p>
          )}

          {!employeesLoading && employeesError && (
            <p role="alert" className="text-sm text-red-700">
              Could not load employees: {employeesError}
            </p>
          )}

          {!employeesLoading && !employeesError && employees.length === 0 && (
            <p className="text-sm text-[#776D68]">No employees found. Register a user first.</p>
          )}

          {employees.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {employees.map((emp) => (
                <label key={emp.value} className="relative">
                  <input type="radio" value={emp.value} className="peer sr-only" {...register("assignedEmployee")} />
                  <span className={`${chipBase} justify-start`}>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7B1D20]/10 text-[10px] font-semibold">
                      {emp.initials}
                    </span>
                    <span className="truncate">{emp.name}</span>
                  </span>
                </label>
              ))}
            </div>
          )}

          {errors.assignedEmployee && <p className={errorClass}>{errors.assignedEmployee.message}</p>}
        </div>

        {/* 04 PRIORITY */}
        <div className="space-y-3 sm:col-span-2">
          <Label className={labelClass}>04 / Priority</Label>
          <div className="grid grid-cols-3 gap-3">
            {priorities.map((p) => (
              <label key={p.value} className="relative">
                <input type="radio" value={p.value} className="peer sr-only" {...register("priority")} />
                <span className={chipBase}>
                  <span className={`h-2 w-2 rounded-full ${p.dot} ring-1 ring-white/60`} />
                  {p.value}
                </span>
              </label>
            ))}
          </div>
          {errors.priority && <p className={errorClass}>{errors.priority.message}</p>}
        </div>

        {/* 05 DUE DATE */}
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="dueDate" className={labelClass}>05 / Due date</Label>
          <Input id="dueDate" type="date" {...register("dueDate")} className={fieldClass} />
          {errors.dueDate && <p className={errorClass}>{errors.dueDate.message}</p>}
        </div>

        {/* 06 TASK STATUS */}
        <div className="space-y-3 sm:col-span-2">
          <Label className={labelClass}>06 / Task status</Label>
          <div className="grid grid-cols-3 overflow-hidden rounded-md border border-[#DED4CB] bg-white">
            {statuses.map((s) => (
              <label key={s} className="relative">
                <input type="radio" value={s} className="peer sr-only" {...register("taskStatus")} />
                <span className="flex h-12 cursor-pointer items-center justify-center gap-2 border-r border-[#DED4CB] px-2 text-center text-xs text-[#443532] transition last:border-r-0 hover:bg-[#F0EBE5] peer-checked:bg-[#7B1D20] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-inset peer-focus-visible:ring-[#E8C8B9] sm:text-sm">
                  {values.taskStatus === s && <Check size={14} />}
                  {s}
                </span>
              </label>
            ))}
          </div>
          {errors.taskStatus && <p className={errorClass}>{errors.taskStatus.message}</p>}
        </div>

        {submitError && (
          <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:col-span-2">
            {submitError}
          </p>
        )}

        {/* SUBMIT */}
        <div className="flex flex-col gap-3 pt-2 sm:col-span-2 sm:flex-row">
          <Button
            type="submit"
            disabled={isSubmitting || filed}
            className="h-12 flex-1 rounded-md bg-[#7B1D20] text-white transition hover:bg-[#641619]"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={17} className="mr-2 animate-spin" /> Saving...
              </>
            ) : (
              <>
                {mode === "edit" ? "Save Changes" : "Create Task"}
                <ArrowUpRight size={17} className="ml-2" />
              </>
            )}
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting}
              className="h-12 rounded-md border-[#DED4CB] sm:w-32"
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}