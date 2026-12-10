import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Sparkles, CalendarDays, ArrowUpRight, ImagePlus, Layers, Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialsOf, formatDate, daysLeft } from "@/lib/formatters";
import { getCurrentUser } from "@/lib/auth";
import AiSummarizer from "@/components/ai/AiSummarizer";

const priorities = [
  { value: "Low", dot: "bg-[#A69B93]" },
  { value: "Medium", dot: "bg-[#C9892B]" },
  { value: "High", dot: "bg-[#7B1D20]" },
];

const statuses = ["Pending", "In Progress", "In Review", "Completed"];

const progressByStatus = { Pending: 12, "In Progress": 45, "In Review": 80, Completed: 100 };

// Same limits as the backend (the backend checks them again)
const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Treats an unselected radio group (null/undefined) as an empty string,
// then checks the value is one of the allowed options.
const choice = (options, message) =>
  z.preprocess(
    (v) => v ?? "",
    z.string().min(1, message).refine((v) => options.includes(v), message)
  );

// "Due date cannot be in the past" only applies when creating a task,
// so older tasks can still be edited.
const buildSchema = (mode, employeeIds, canChangeAssignment) =>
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

    assignedTo: canChangeAssignment
      ? z
          .array(z.string())
          .refine((ids) => ids.length >= 1, "Please select at least one employee")
          .refine((ids) => ids.every((id) => employeeIds.includes(id)), "Please select a valid employee")
      : z.array(z.string()),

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
 *  - onSubmit: async (taskData, imageFiles) => void   (call your service here, throw on error)
 *  - onDone:   called after a successful save (navigate away here)
 *  - onCancel: optional, shows a Cancel button
 */
export default function TaskForm({
  mode = "create",
  task,
  employees = [],
  teams = [],
  projects = [],
  initialAssignees = [],
  initialProjectId = "",
  onSubmit,
  onDone,
  onCancel,
}) {
  const role = getCurrentUser()?.role;
  const canChangeAssignment = role === "admin" || role === "manager";
  const [filed, setFiled] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [files, setFiles] = useState([]); // images picked for a new task
  const [imageError, setImageError] = useState("");
  const [projectId, setProjectId] = useState(task?.projectId || initialProjectId || "");
  const [teamMode, setTeamMode] = useState(task?.teamId ? "existing" : "none");
  const [selectedTeamId, setSelectedTeamId] = useState(task?.teamId ?? "");
  const [newTeamName, setNewTeamName] = useState("");
  const fileInputRef = useRef(null);
  const employeeOptions = useMemo(
    () => employees.map((u) => ({ value: u._id, label: u.name, initials: initialsOf(u.name) })),
    [employees]
  );
  const schema = useMemo(
    () => buildSchema(mode, employeeOptions.map((e) => e.value), canChangeAssignment),
    [mode, employeeOptions, canChangeAssignment]
  );

  const defaultAssignees = Array.isArray(task?.assignedTo)
    ? task.assignedTo
    : task?.assignedTo
      ? [task.assignedTo]
      : initialAssignees.filter((id) => employeeOptions.some((e) => e.value === id));

  const {
    register,
    handleSubmit,
    watch,
    setvalue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      taskTitle: task?.title ?? "",
      description: task?.description ?? "",
      assignedTo: defaultAssignees,
      priority: task?.priority ?? "",
      dueDate: task?.dueDate ?? "",
      taskStatus: task?.status ?? "Pending",
    },
  });

  const values = watch();

  // Small previews of the picked images
  const previews = useMemo(
    () => files.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    [files]
  );
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews]);

  const handleFiles = (e) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = ""; // lets you pick the same file again later

    let error = "";
    const accepted = [];
    for (const file of picked) {
      if (!IMAGE_TYPES.includes(file.type)) {
        error ||= `${file.name}: only JPG, PNG and WEBP images are allowed.`;
      } else if (file.size > MAX_IMAGE_SIZE) {
        error ||= `${file.name}: the image is larger than 2 MB.`;
      } else {
        accepted.push(file);
      }
    }

    const next = [...files, ...accepted];
    if (next.length > MAX_IMAGES) error ||= `You can add at most ${MAX_IMAGES} images.`;
    setFiles(next.slice(0, MAX_IMAGES));
    setImageError(error);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setImageError("");
  };
  const progress = progressByStatus[values.taskStatus] ?? 12;
  const selectedEmployees = employeeOptions.filter((e) => values.assignedTo?.includes(e.value));
  const employee = selectedEmployees[0];
  const canAssignTeam = canChangeAssignment && selectedEmployees.length >= 2;
  const previewTeamName =
    canAssignTeam && teamMode === "existing"
      ? teams.find((t) => t._id === selectedTeamId)?.name ?? ""
      : canAssignTeam && teamMode === "new"
        ? newTeamName.trim()
        : !canChangeAssignment
          ? task?.teamName ?? ""
          : "";

  const submit = async (data) => {
    setSubmitError("");
    if (canAssignTeam && teamMode === "existing" && !selectedTeamId) {
      setSubmitError("Please choose a team or select 'No team'.");
      return;
    }
    if (canAssignTeam && teamMode === "new" && newTeamName.trim().length < 2) {
      setSubmitError("Team name must be at least 2 characters.");
      return;
    }

    const teamPayload = {};
    if (canChangeAssignment) {
      if (!canAssignTeam || teamMode === "none") {
        if (mode === "edit" && task?.teamId) teamPayload.teamId = null;
      } else if (teamMode === "existing") {
        teamPayload.teamId = selectedTeamId;
      } else if (teamMode === "new") {
        teamPayload.teamName = newTeamName.trim();
      }
    }

    try {
      await onSubmit({
        title: data.taskTitle,
        description: data.description,
        ...(canChangeAssignment ? { assignedTo: data.assignedTo, project: projectId || null } : {}),
        ...teamPayload,
        priority: data.priority,
        dueDate: data.dueDate,
        status: data.taskStatus,
      }, files);
      setFiled(true);
      setTimeout(() => onDone?.(), 900);
    } catch (err) {
      setSubmitError(err.message || "Could not save the task. Please try again.");
    }
  };

  const fieldClass =
    "h-11 rounded-lg border-[#E5DDD5] bg-[#FAF7F4] text-[#292323] placeholder:text-[#A69B93] focus-visible:ring-2 focus-visible:ring-[#7B1D20]";
  const labelClass = "text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]";
  const errorClass = "text-xs text-red-700";
  const chipBase =
    "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-4 py-3 text-sm text-[#443532] transition hover:border-[#7B1D20] peer-checked:border-[#7B1D20] peer-checked:bg-[#7B1D20] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[#7B1D20] peer-focus-visible:ring-offset-2";

  return (
    <div className="grid gap-8 lg:grid-cols-5">
      {/* LIVE PREVIEW */}
      <aside className="order-2 lg:order-1 lg:col-span-2">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#7B1D20] to-[#581215] p-6 text-[#FAF8F5] shadow-lg sm:p-8 lg:sticky lg:top-24">
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[#8E3032]/40" />

          <div className="relative z-10 mb-6 flex items-center gap-2 text-[#E8C8B9]">
            <Sparkles size={16} />
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em]">Live preview</p>
          </div>

          <div
            className={`relative z-10 rounded-xl bg-[#FAF7F4] text-[#292323] shadow-xl transition duration-500 ${
              filed ? "rotate-0" : "-rotate-1 hover:rotate-0"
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
                    <p className="text-xs font-medium">
                      {selectedEmployees.length
                        ? selectedEmployees.map((person) => person.label).join(", ")
                        : task?.assignedName || "Unassigned"}
                    </p>
                    {previewTeamName && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#7B1D20]">
                        <Layers size={10} /> Team: {previewTeamName}
                      </p>
                    )}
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
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DED4CB]">
                  <div
                    className="h-full rounded-full bg-[#7B1D20] transition-all duration-700"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* SAVED STAMP */}
            <div
              className={`pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-[#F0EBE5]/75 backdrop-blur-xs transition duration-500 ${
                filed ? "opacity-100" : "opacity-0"
              }`}
            >
              <div
                className={`-rotate-12 rounded-lg border-4 border-[#7B1D20] px-6 py-2 font-serif text-3xl italic text-[#7B1D20] transition duration-500 ${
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
        className="order-1 grid grid-cols-1 gap-x-6 gap-y-7 rounded-2xl border border-[#E5DDD5] bg-white p-6 shadow-2xs sm:grid-cols-2 sm:p-8 lg:order-2 lg:col-span-3"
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
            className="min-h-32 w-full resize-y rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] p-3 text-sm text-[#292323] outline-none transition placeholder:text-[#A69B93] focus:ring-2 focus:ring-[#7B1D20]"
          />
          {errors.description && <p className={errorClass}>{errors.description.message}</p>}
                    <AiSummarizer
            text={values.description}
            onUseSummary={(summary) =>
              setValue("description", summary, { shouldDirty: true, shouldValidate: true })
            }
            className="mt-3"
          />
        </div>

        {/* 03 ASSIGNED EMPLOYEE */}
        {canChangeAssignment ? (
          <div className="space-y-3 sm:col-span-2">
            <Label className={labelClass}>03 / Assigned team members</Label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {employeeOptions.map((emp) => (
                <label key={emp.value} className="relative">
                  <input type="checkbox" value={emp.value} className="peer sr-only" {...register("assignedTo")} />
                  <span className={`${chipBase} justify-start`}>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#7B1D20]/10 text-[10px] font-semibold">
                      {emp.initials}
                    </span>
                    {emp.label}
                  </span>
                </label>
              ))}
            </div>
            {employeeOptions.length === 0 && (
              <p className="text-sm text-[#746967]">No employees found. Add an employee account first.</p>
            )}
            {errors.assignedTo && <p className={errorClass}>{errors.assignedTo.message}</p>}

            {canChangeAssignment && (
              <div className="mt-3 space-y-2">
                <Label htmlFor="taskProject" className={labelClass}>Project (optional)</Label>
                <select
                  id="taskProject"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-3 text-sm text-[#292323]"
                >
                  <option value="">No project linked</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.status})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Team assignment unlocked when 2+ employees share the task */}
            {canAssignTeam ? (
              <div className="mt-3 space-y-3 rounded-xl border border-[#E5DDD5] bg-[#FAF7F4] p-4">
                <div className="flex items-center gap-2 text-[#7B1D20]">
                  <Layers size={15} />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                    Team assignment ({selectedEmployees.length} employees sharing this task)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["none", "No team"],
                    ...(teams.length > 0 ? [["existing", "Existing team"]] : []),
                    ["new", "Create new team"],
                  ].map(([modeKey, label]) => (
                    <button
                      key={modeKey}
                      type="button"
                      onClick={() => setTeamMode(modeKey)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        teamMode === modeKey
                          ? "border-[#7B1D20] bg-[#7B1D20] text-white"
                          : "border-[#E5DDD5] bg-white text-[#443532] hover:border-[#7B1D20]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {teamMode === "existing" && teams.length > 0 && (
                  <select
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    aria-label="Select existing team"
                    className="h-11 w-full rounded-lg border border-[#E5DDD5] bg-white px-3 text-sm text-[#292323]"
                  >
                    <option value="">Select a team...</option>
                    {teams.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.name} ({t.members?.length ?? 0} members)
                      </option>
                    ))}
                  </select>
                )}

                {teamMode === "new" && (
                  <Input
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="Enter team name (e.g. Frontend Squad)"
                    aria-label="New team name"
                    className="h-11 rounded-lg border-[#E5DDD5] bg-white text-[#292323] placeholder:text-[#A69B93] focus-visible:ring-2 focus-visible:ring-[#7B1D20]"
                  />
                )}
              </div>
            ) : (
              <p className="text-xs text-[#746967]">
                Select 2 or more employees to assign them to the same team.
              </p>
            )}
          </div>
        ) : mode === "edit" ? (
          <div className="space-y-2 sm:col-span-2">
            <Label className={labelClass}>03 / Assigned team</Label>
            <div className="rounded-xl border border-[#E5DDD5] bg-[#FAF7F4] p-3.5 text-sm text-[#746967]">
              <p>
                {selectedEmployees.length
                  ? selectedEmployees.map((person) => person.label).join(", ")
                  : task?.assignedName || "Unassigned"}
              </p>
              {task?.teamName && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#7B1D20]">
                  <Layers size={12} /> Team: {task.teamName}
                </p>
              )}
            </div>
          </div>
        ) : null}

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
          <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] sm:grid-cols-4">
            {statuses.map((s) => (
              <label key={s} className="relative">
                <input type="radio" value={s} className="peer sr-only" {...register("taskStatus")} />
                <span className="flex h-11 cursor-pointer items-center justify-center gap-1.5 border-b border-r border-[#E5DDD5] px-2 text-center text-xs text-[#443532] transition hover:bg-[#F0EBE5] peer-checked:bg-[#7B1D20] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-inset peer-focus-visible:ring-[#E8C8B9] sm:border-b-0 sm:text-xs">
                  {values.taskStatus === s && <Check size={13} />}
                  {s}
                </span>
              </label>
            ))}
          </div>
          {errors.taskStatus && <p className={errorClass}>{errors.taskStatus.message}</p>}
        </div>

        {/* 07 IMAGES (new tasks only) */}
        {mode === "create" && (
          <div className="space-y-3 sm:col-span-2">
            <Label className={labelClass}>07 / Images (optional)</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              multiple
              onChange={handleFiles}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={files.length >= MAX_IMAGES}
              className="h-11 rounded-lg border-[#DED4CB] bg-[#FAF7F4] text-[#7B1D20]"
            >
              <ImagePlus size={16} className="mr-2" />
              Add images ({files.length}/{MAX_IMAGES})
            </Button>
            <p className="text-xs text-[#9A7770]">JPG, PNG or WEBP, up to 2 MB each, maximum 5 images.</p>
            {imageError && <p className={errorClass}>{imageError}</p>}

            {previews.length > 0 && (
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {previews.map((p, i) => (
                  <li key={p.url} className="relative aspect-square overflow-hidden rounded-xl border border-[#E5DDD5] bg-white">
                    <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeFile(i)}
                      aria-label={`Remove ${p.name}`}
                      className="absolute right-1.5 top-1.5 rounded-full bg-black/65 p-1 text-white hover:bg-black/85"
                    >
                      <X size={12} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {submitError && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:col-span-2">
            {submitError}
          </p>
        )}

        {/* SUBMIT */}
        <div className="flex flex-col gap-3 pt-2 sm:col-span-2 sm:flex-row">
          <Button
            type="submit"
            disabled={isSubmitting || filed}
            className="h-11 flex-1 rounded-lg bg-[#7B1D20] text-white shadow-xs transition hover:bg-[#641619]"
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
              className="h-11 rounded-lg border-[#DED4CB] sm:w-32"
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}