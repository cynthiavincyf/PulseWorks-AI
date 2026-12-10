import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowUpRight, Check, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PROJECT_STATUSES = ["Planning", "Active", "On Hold", "Completed"];

const schema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Project name must be at least 2 characters")
      .max(120, "Project name must be 120 characters or fewer"),
    description: z.string().trim().max(1500, "Description must be 1500 characters or fewer").optional(),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
    status: z.enum(PROJECT_STATUSES),
    managerId: z.string().min(1, "Please select a project manager"),
    teamIds: z.array(z.string()).default([]),
  })
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    message: "End date must be on or after the start date",
    path: ["endDate"],
  });

export default function ProjectForm({
  mode = "create",
  project,
  managers = [],
  teams = [],
  defaultManagerId = "",
  onSubmit,
  onDone,
  onCancel,
}) {
  const [submitError, setSubmitError] = useState("");
  const defaultValues = useMemo(
    () => ({
      name: project?.name ?? "",
      description: project?.description ?? "",
      startDate: project?.startDate ? String(project.startDate).slice(0, 10) : "",
      endDate: project?.endDate ? String(project.endDate).slice(0, 10) : "",
      status: project?.status ?? "Planning",
      managerId: project?.manager?._id ?? project?.manager ?? defaultManagerId ?? "",
      teamIds: (project?.teams ?? []).map((t) => String(t?._id ?? t)),
    }),
    [project, defaultManagerId]
  );

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues,
  });

  const selectedStatus = watch("status");

  const submit = async (data) => {
    setSubmitError("");
    try {
      await onSubmit(data);
      onDone?.();
    } catch (err) {
      setSubmitError(err.message || "Could not save project.");
    }
  };

  const fieldClass =
    "h-11 rounded-lg border-[#E5DDD5] bg-[#FAF7F4] text-[#292323] placeholder:text-[#A69B93] focus-visible:ring-2 focus-visible:ring-[#7B1D20]";
  const labelClass = "text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7B1D20]";
  const errorClass = "text-xs text-red-700";

  return (
    <form
      noValidate
      onSubmit={handleSubmit(submit)}
      className="animate-page-enter space-y-6 rounded-2xl border border-[#E5DDD5] bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="border-b border-[#EFEAE4] pb-4">
        <h2 className="font-serif text-2xl text-[#292323]">
          {mode === "edit" ? `Edit "${project?.name}"` : "Create a new project"}
        </h2>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="projectName" className={labelClass}>01 / Project name</Label>
          <Input
            id="projectName"
            placeholder="e.g. Q4 Platform Launch"
            {...register("name")}
            className={fieldClass}
          />
          {errors.name && <p className={errorClass}>{errors.name.message}</p>}
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="projectDesc" className={labelClass}>02 / Description</Label>
          <textarea
            id="projectDesc"
            placeholder="Describe project goals, milestones, and deliverables..."
            {...register("description")}
            className="min-h-24 w-full resize-y rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] p-3 text-sm text-[#292323] outline-none placeholder:text-[#A69B93] focus:ring-2 focus:ring-[#7B1D20]"
          />
          {errors.description && <p className={errorClass}>{errors.description.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="startDate" className={labelClass}>03 / Start date</Label>
          <Input id="startDate" type="date" {...register("startDate")} className={fieldClass} />
          {errors.startDate && <p className={errorClass}>{errors.startDate.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="endDate" className={labelClass}>04 / End date</Label>
          <Input id="endDate" type="date" {...register("endDate")} className={fieldClass} />
          {errors.endDate && <p className={errorClass}>{errors.endDate.message}</p>}
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="managerId" className={labelClass}>05 / Project manager</Label>
          <select
            id="managerId"
            {...register("managerId")}
            className="h-11 w-full rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] px-3 text-sm text-[#292323]"
          >
            <option value="">Select a manager...</option>
            {managers.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name} ({m.role})
              </option>
            ))}
          </select>
          {errors.managerId && <p className={errorClass}>{errors.managerId.message}</p>}
        </div>

        <div className="space-y-2.5 sm:col-span-2">
          <Label className={labelClass}>06 / Status</Label>
          <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-[#E5DDD5] bg-[#FAF7F4] sm:grid-cols-4">
            {PROJECT_STATUSES.map((s) => (
              <label key={s} className="relative">
                <input type="radio" value={s} className="peer sr-only" {...register("status")} />
                <span className="flex h-11 cursor-pointer items-center justify-center gap-1.5 border-b border-r border-[#E5DDD5] px-2 text-xs font-medium text-[#443532] transition hover:bg-[#EFE9E2] peer-checked:bg-[#7B1D20] peer-checked:text-white sm:border-b-0">
                  {selectedStatus === s && <Check size={13} />}
                  {s}
                </span>
              </label>
            ))}
          </div>
          {errors.status && <p className={errorClass}>{errors.status.message}</p>}
        </div>

        <div className="space-y-2.5 sm:col-span-2">
          <Label className={labelClass}>07 / Assigned teams (optional)</Label>
          {teams.length === 0 ? (
            <p className="text-xs text-[#746967]">No teams created yet.</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-3">
              {teams.map((t) => (
                <label key={t._id} className="relative">
                  <input type="checkbox" value={t._id} className="peer sr-only" {...register("teamIds")} />
                  <span className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E5DDD5] bg-[#FAF7F4] px-3.5 py-2.5 text-xs font-medium text-[#443532] transition hover:border-[#7B1D20] peer-checked:border-[#7B1D20] peer-checked:bg-[#7B1D20] peer-checked:text-white">
                    <span className="truncate">{t.name}</span>
                    <span className="ml-2 text-[10px] opacity-80">({t.members?.length ?? 0})</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {submitError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {submitError}
        </p>
      )}

      <div className="flex flex-wrap gap-3 pt-1">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-11 rounded-lg bg-[#7B1D20] px-6 text-white shadow-xs hover:bg-[#641619]"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="mr-2 animate-spin" /> Saving...
            </>
          ) : (
            <>
              {mode === "edit" ? "Save Changes" : "Create Project"}
              <ArrowUpRight size={16} className="ml-1.5" />
            </>
          )}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} className="h-11 rounded-lg border-[#DED4CB]">
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
