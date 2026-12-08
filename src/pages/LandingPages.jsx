import { useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowUpRight,
  Sparkles,
  Shield,
  Users,
  Brain,
  Files,
  Activity,
  Check,
  Menu,
  X,
  ArrowRight,
  Zap,
  Layers,
  ShieldCheck,
  ListTodo,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const photos = {
  hero: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=1400&auto=format&fit=crop&q=85",
  team: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=1200&auto=format&fit=crop&q=85",
  workspace: "https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=1200&auto=format&fit=crop&q=85",
  notebook: "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=1200&auto=format&fit=crop&q=85",
  meeting: "https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=1200&auto=format&fit=crop&q=85",
};

const rolePreviews = {
  admin: {
    badge: "Admin Dashboard",
    headline: "Full team visibility & task assignment.",
    summary:
      "Inspect every employee's workload, assign tasks to individuals or groups, and organize employees sharing a task into dedicated teams.",
    points: [
      "View all employees and active task counts",
      "Assign tasks to one or multiple employees",
      "Group 2+ employees on a shared task into a team",
    ],
    sampleTitle: "Q4 Product Launch Plan",
    sampleMeta: "3 employees · Assigned to Launch Squad",
    sampleStatus: "In Progress",
  },
  employee: {
    badge: "Employee Workspace",
    headline: "Transparent tasks, full ownership of yours.",
    summary:
      "See all tasks across the team to stay aligned, while editing and deleting only the tasks assigned to you.",
    points: [
      "View every task across the organization",
      "Filter between All Tasks and My Tasks",
      "Edit and delete only your own tasks",
    ],
    sampleTitle: "Customer Onboarding Guide",
    sampleMeta: "Assigned to you · Design Team",
    sampleStatus: "Completed",
  },
};

function LandingPages() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewRole, setPreviewRole] = useState("admin");

  const closeMenu = () => setMobileMenuOpen(false);
  const activeRole = rolePreviews[previewRole];

  const navigation = [
    ["Home", "#home"],
    ["Workspace", "#workspace"],
    ["Features", "#features"],
    ["AI Assistant", "#assistant"],
    ["About", "#about"],
    ["Contact", "#contact"],
  ];

  return (
    <main className="min-h-screen overflow-hidden bg-[#F4EFEA] text-[#241D1E] selection:bg-[#7B1D20] selection:text-white">
      <style>{`
        html {
          scroll-behavior: smooth;
          scroll-padding-top: 90px;
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .fade-up { animation: fadeUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .delay-100 { animation-delay: .08s; }
        .delay-200 { animation-delay: .16s; }
        .delay-300 { animation-delay: .24s; }
        .editorial {
          font-family: Georgia, 'Times New Roman', serif;
          font-weight: 400;
          letter-spacing: -0.04em;
        }
        .image-frame {
          overflow: hidden;
          background: #E5DDD5;
        }
        .image-frame img {
          transition: transform .7s ease;
        }
        .image-frame:hover img {
          transform: scale(1.045);
        }
      `}</style>

      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 border-b border-[#E5DDD5] bg-[#FAF7F4]/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="flex h-[76px] items-center justify-between">
            <Link to="/" onClick={closeMenu} className="group flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7B1D20] text-white shadow-xs transition group-hover:bg-[#5D1518]">
                <Sparkles size={20} />
              </div>
              <span className="text-lg font-bold tracking-tight">
                PulseWorks <span className="text-[#7B1D20]">AI</span>
              </span>
            </Link>

            <div className="hidden items-center gap-7 text-[13px] font-medium text-[#625758] lg:flex">
              {navigation.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  className="rounded-lg px-2 py-1 transition hover:bg-[#EFE9E2] hover:text-[#7B1D20]"
                >
                  {label}
                </a>
              ))}
            </div>

            <div className="hidden items-center gap-2.5 text-sm sm:flex">
              <Button
                asChild
                variant="ghost"
                className="h-10 rounded-xl px-4 font-medium text-[#443532] hover:bg-[#EFE9E2] hover:text-[#7B1D20]"
              >
                <Link to="/login">Log in</Link>
              </Button>

              <Button
                asChild
                className="h-10 rounded-xl bg-[#7B1D20] px-5 font-medium text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#5D1518] hover:shadow-sm"
              >
                <Link to="/register">
                  Get started <ArrowUpRight size={16} className="ml-1.5" />
                </Link>
              </Button>
            </div>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded-xl p-2 hover:bg-[#EFE9E2] lg:hidden"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="animate-page-enter absolute left-4 right-4 top-[82px] rounded-2xl border border-[#E5DDD5] bg-white p-6 shadow-2xl lg:hidden">
              <div className="flex flex-col gap-4 text-sm font-medium text-[#443532]">
                {navigation.map(([label, href]) => (
                  <a
                    key={label}
                    href={href}
                    onClick={closeMenu}
                    className="rounded-lg px-2 py-1.5 hover:bg-[#F4EFEA] hover:text-[#7B1D20]"
                  >
                    {label}
                  </a>
                ))}

                <div className="flex flex-col gap-2.5 border-t border-[#EFEAE4] pt-4">
                  <Button
                    asChild
                    variant="outline"
                    className="h-11 rounded-xl border-[#DED4CB] bg-white hover:border-[#7B1D20] hover:text-[#7B1D20]"
                  >
                    <Link to="/login" onClick={closeMenu}>Log in</Link>
                  </Button>

                  <Button
                    asChild
                    className="h-11 rounded-xl bg-[#7B1D20] text-white hover:bg-[#5D1518]"
                  >
                    <Link to="/register" onClick={closeMenu}>Get started</Link>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* HERO SECTION */}
      <section id="home" className="relative mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
        <div className="pointer-events-none absolute -top-24 right-10 h-80 w-80 rounded-full bg-[#7B1D20]/6 blur-3xl" />

        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <div className="fade-up inline-flex items-center gap-2 rounded-full border border-[#E5DDD5] bg-white px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#7B1D20] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#7B1D20]" />
              Intelligence for modern teams
            </div>

            <h1 className="editorial fade-up delay-100 mt-7 text-6xl leading-[1.04] sm:text-7xl lg:text-[78px]">
              Less busywork.
              <span className="mt-2 block italic text-[#7B1D20]">
                More meaningful work.
              </span>
            </h1>

            <p className="fade-up delay-200 mt-6 max-w-lg text-base leading-8 text-[#746967]">
              Tasks, teams, and role-based workflows in one place.
              PulseWorks keeps admins in control and gives every employee complete clarity.
            </p>

            <div className="fade-up delay-300 mt-9 flex flex-wrap gap-3">
              <Button
                asChild
                className="h-12 gap-2 rounded-xl bg-[#7B1D20] px-7 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#5D1518] hover:shadow-md"
              >
                <Link to="/register">
                  Get started <ArrowUpRight size={17} />
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                className="h-12 gap-2 rounded-xl border-[#D5CBC3] bg-white px-7 text-sm font-medium text-[#292323] transition hover:-translate-y-0.5 hover:border-[#7B1D20] hover:text-[#7B1D20]"
              >
                <a href="#workspace">
                  Explore workspace <ArrowRight size={16} />
                </a>
              </Button>
            </div>

            <div className="mt-10 flex flex-wrap gap-3 text-xs text-[#625758]">
              {["Role-based access", "Shared team grouping", "Cloud-backed attachments"].map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD5] bg-white px-3.5 py-1.5 shadow-2xs"
                >
                  <Check size={13} className="text-[#7B1D20]" />
                  {pill}
                </span>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="image-frame rounded-3xl border-[6px] border-white shadow-2xl shadow-[#4A1C1E]/12">
              <img
                src={photos.hero}
                alt="Modern collaborative workspace"
                className="h-[360px] w-full object-cover sm:h-[470px]"
              />
            </div>

            <div className="absolute -bottom-6 -left-2 max-w-[250px] rounded-2xl bg-gradient-to-br from-[#7B1D20] to-[#581215] p-5 text-[#F0EBE5] shadow-xl sm:-left-7">
              <Sparkles size={18} className="mb-2.5 text-[#E6B9B4]" />
              <p className="editorial text-2xl leading-tight">
                Work smarter.
                <span className="block italic text-[#E6B9B4]">Together.</span>
              </p>
              <p className="mt-2.5 text-[10px] font-semibold uppercase tracking-widest text-[#E8D3D0]/85">
                The PulseWorks approach
              </p>
            </div>

            <div className="absolute -right-2 -top-4 hidden rounded-full border border-[#E5DDD5] bg-white/95 px-4 py-2 text-[11px] font-semibold tracking-wider text-[#7B1D20] shadow-lg backdrop-blur-sm sm:block">
              WORK · CONNECT · CREATE
            </div>
          </div>
        </div>
      </section>

      {/* EDITORIAL INTRO STRIP */}
      <section className="bg-gradient-to-r from-[#7B1D20] via-[#6D181B] to-[#581215] py-5 text-[#F0EBE5]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-12 gap-y-3 px-5 text-xs font-medium uppercase tracking-[0.22em] md:justify-between md:px-10">
          <span>Projects</span>
          <span className="text-[#D9A8A5]">•</span>
          <span>Employees</span>
          <span className="text-[#D9A8A5]">•</span>
          <span>Shared Teams</span>
          <span className="text-[#D9A8A5]">•</span>
          <span>Progress</span>
        </div>
      </section>

      {/* INTERACTIVE ROLE PREVIEW + WORKSPACE GALLERY */}
      <section id="workspace" className="bg-[#F4EFEA] py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7B1D20]">
                Inside PulseWorks
              </p>
              <h2 className="editorial mt-3 text-5xl sm:text-6xl">
                Built for every <span className="italic text-[#7B1D20]">role.</span>
              </h2>
            </div>

            <div className="inline-flex rounded-xl border border-[#E5DDD5] bg-white p-1.5 shadow-2xs">
              {[
                ["admin", "Admin view", ShieldCheck],
                ["employee", "Employee view", ListTodo],
              ].map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreviewRole(key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    previewRole === key
                      ? "bg-[#7B1D20] text-white shadow-xs"
                      : "text-[#625758] hover:text-[#292323]"
                  }`}
                >
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Role Spotlight Card */}
          <div
            key={previewRole}
            className="animate-page-enter mt-10 grid gap-8 rounded-3xl border border-[#E5DDD5] bg-white p-6 shadow-sm md:grid-cols-12 md:p-10"
          >
            <div className="space-y-5 md:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7B1D20]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#7B1D20]">
                {activeRole.badge}
              </span>
              <h3 className="editorial text-3xl text-[#292323] sm:text-4xl">
                {activeRole.headline}
              </h3>
              <p className="max-w-xl text-sm leading-7 text-[#746967]">
                {activeRole.summary}
              </p>
              <ul className="space-y-3 pt-1">
                {activeRole.points.map((point) => (
                  <li key={point} className="flex items-center gap-3 text-sm text-[#443532]">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                      <Check size={13} />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#E5DDD5] bg-[#FAF7F4] p-6 md:col-span-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7770]">
                  Sample task card
                </p>
                <div className="mt-4 rounded-xl border border-[#E5DDD5] bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#7B1D20]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#7B1D20]">
                      {activeRole.sampleStatus}
                    </span>
                    <Layers size={14} className="text-[#9A7770]" />
                  </div>
                  <p className="mt-3 font-serif text-2xl text-[#292323]">
                    {activeRole.sampleTitle}
                  </p>
                  <p className="mt-2 text-xs text-[#746967]">{activeRole.sampleMeta}</p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#E5DDD5] pt-4">
                <span className="text-xs text-[#746967]">Ready to try it live?</span>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#7B1D20] hover:underline"
                >
                  Sign in <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-12">
            <div className="group md:col-span-7">
              <div className="image-frame rounded-3xl border-[5px] border-white shadow-lg">
                <img
                  src={photos.workspace}
                  alt="Organized creative workspace"
                  loading="lazy"
                  className="h-[280px] w-full object-cover sm:h-[360px]"
                />
              </div>

              <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">
                01 / Project management
              </p>
              <h3 className="editorial mt-2 text-3xl">Ideas become projects.</h3>
              <p className="mt-2 text-sm leading-7 text-[#746967]">
                Organize plans, track progress, and keep priorities visible.
              </p>
            </div>

            <div className="group md:col-span-5 md:mt-14">
              <div className="image-frame rounded-3xl border-[5px] border-white shadow-lg">
                <img
                  src={photos.team}
                  alt="Team members collaborating"
                  loading="lazy"
                  className="h-[260px] w-full object-cover sm:h-[300px]"
                />
              </div>

              <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">
                02 / Collaboration
              </p>
              <h3 className="editorial mt-2 text-3xl">Better, together.</h3>
              <p className="mt-2 text-sm leading-7 text-[#746967]">
                Group employees sharing the same task into unified teams.
              </p>
            </div>

            <div className="group md:col-span-5">
              <div className="image-frame rounded-3xl border-[5px] border-white shadow-lg">
                <img
                  src={photos.notebook}
                  alt="Notebook and writing materials"
                  loading="lazy"
                  className="h-[280px] w-full object-cover"
                />
              </div>

              <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7B1D20]">
                03 / Organization
              </p>
              <h3 className="editorial mt-2 text-3xl">Keep every detail.</h3>
              <p className="mt-2 text-sm leading-7 text-[#746967]">
                Attach images, track due dates, and keep work transparent.
              </p>
            </div>

            <div className="flex flex-col justify-center rounded-3xl bg-gradient-to-br from-[#7B1D20] to-[#581215] p-8 text-[#F0EBE5] shadow-xl md:col-span-7 md:p-12">
              <Sparkles size={24} className="text-[#E6B9B4]" />

              <h3 className="editorial mt-6 text-5xl leading-tight">
                Less searching.
                <span className="block italic text-[#E6B9B4]">More creating.</span>
              </h3>

              <p className="mt-5 max-w-md text-sm leading-7 text-[#E8D3D0]">
                A connected workspace designed to help teams spend their energy on the work that matters.
              </p>

              <a
                href="#features"
                className="mt-7 inline-flex w-fit items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/20"
              >
                Explore features <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="border-t border-[#E5DDD5] bg-[#EAE3DC] py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7B1D20]">
              Everything connected
            </p>
            <h2 className="editorial mt-4 text-5xl leading-tight sm:text-6xl">
              Your work. <span className="italic text-[#7B1D20]">In sync.</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-8 text-[#746967]">
              A thoughtfully connected system that removes friction from everyday workflows.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Feature
              icon={<Activity />}
              number="01"
              title="Project intelligence"
              description="See progress, priorities, and project health without digging through endless updates."
            />
            <Feature
              icon={<Users />}
              number="02"
              title="Team collaboration"
              description="Assign tasks across employees and automatically group shared work into teams."
            />
            <Feature
              icon={<Brain />}
              number="03"
              title="Priority radar"
              description="Surface urgent high-priority deadlines so nothing critical slips through."
            />
            <Feature
              icon={<Files />}
              number="04"
              title="Visual attachments"
              description="Upload and manage task images with secure cloud storage."
            />
            <Feature
              icon={<Zap />}
              number="05"
              title="Connected workflows"
              description="Employees see all team tasks while retaining edit & delete control over their own."
            />
            <Feature
              icon={<Shield />}
              number="06"
              title="Security at its core"
              description="Server-verified JWT sessions, hashed passwords, and role-based permissions."
            />
          </div>
        </div>
      </section>

      {/* AI ASSISTANT */}
      <section id="assistant" className="bg-gradient-to-b from-[#292323] to-[#201A1B] py-24 text-[#F0EBE5] md:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 md:grid-cols-2 md:px-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D99AA8]">
              A smarter way to work
            </p>
            <h2 className="editorial mt-4 text-5xl leading-tight sm:text-6xl">
              Meet your
              <span className="block italic text-[#D99AA8]">AI companion.</span>
            </h2>
            <p className="mt-6 max-w-lg text-sm leading-8 text-[#C5B8B0]">
              Bring intelligent assistance into your workflow. Make information easier to understand and turn everyday tasks into manageable steps.
            </p>

            <div className="mt-9 space-y-6">
              <AssistantFeature
                title="Task clarity"
                description="Turn complex objectives into clear, assignable work."
              />
              <AssistantFeature
                title="Deadline awareness"
                description="Highlight urgent high-priority work across teams."
              />
              <AssistantFeature
                title="Focused summaries"
                description="Review team workload and completion rates at a glance."
              />
            </div>
          </div>

          <div className="rounded-3xl border border-[#76515C]/60 bg-[#3A292F]/80 p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between border-b border-[#76515C]/60 pb-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#7B1D20]">
                  <Sparkles size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold">Pulse AI</p>
                  <p className="mt-0.5 text-xs text-[#C5B8B0]">Workspace assistant</p>
                </div>
              </div>

              <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-[#D99AA8]">
                Preview
              </span>
            </div>

            <div className="space-y-5 py-7">
              <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-[#7B1D20] p-4 shadow-sm">
                <p className="text-xs leading-6">
                  Help me organize my team's upcoming project tasks.
                </p>
              </div>

              <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-[#FAF7F4] p-5 text-[#292323] shadow-sm">
                <div className="flex items-center gap-2">
                  <Sparkles size={15} className="text-[#7B1D20]" />
                  <span className="text-xs font-semibold">Pulse AI</span>
                </div>

                <p className="mt-3 text-xs leading-6">Here is a suggested starting point:</p>

                <ul className="mt-3 space-y-3 text-xs">
                  {[
                    "Review project requirements",
                    "Assign shared team responsibilities",
                    "Set priority & due dates",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <Check size={14} className="text-[#7B1D20]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="border-t border-[#76515C]/60 pt-4 text-center text-[11px] text-[#C5B8B0]">
              Concept preview · Priority Radar active in Admin Dashboard
            </p>
          </div>
        </div>
      </section>

      {/* SECURITY */}
      <section id="security" className="bg-[#EAE3DC] py-20">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="grid gap-10 rounded-3xl border border-[#D5CBC3] bg-white p-8 shadow-sm md:grid-cols-2 md:items-center md:p-14">
            <div>
              <div className="flex items-center gap-2.5 text-[#7B1D20]">
                <Shield size={18} />
                <span className="text-xs font-semibold uppercase tracking-[0.18em]">
                  Security first
                </span>
              </div>

              <h2 className="editorial mt-4 text-5xl leading-tight">
                Your workspace.
                <span className="block italic text-[#7B1D20]">Your control.</span>
              </h2>

              <p className="mt-5 max-w-md text-sm leading-8 text-[#746967]">
                Build an organized environment with role-based permissions, verified JWT sessions, and protected file uploads.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <SecurityItem text="Role-based access" />
              <SecurityItem text="Encrypted passwords" />
              <SecurityItem text="Ownership checks" />
              <SecurityItem text="Protected uploads" />
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="bg-[#F4EFEA] py-24 md:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 md:grid-cols-2 md:px-10">
          <div className="image-frame rounded-3xl border-[6px] border-white shadow-xl">
            <img
              src={photos.meeting}
              alt="Team meeting around a table"
              loading="lazy"
              className="h-[320px] w-full object-cover sm:h-[460px]"
            />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7B1D20]">
              About PulseWorks
            </p>

            <h2 className="editorial mt-4 text-5xl leading-tight sm:text-6xl">
              Built for teams that
              <span className="block italic text-[#7B1D20]">value clarity.</span>
            </h2>

            <div className="mt-10 space-y-8">
              <AboutItem
                number="01"
                title="One connected space"
                text="Projects, employees, and shared teams live together so nothing slips through the cracks."
              />
              <AboutItem
                number="02"
                title="Clear ownership"
                text="Everyone sees the whole board while keeping edit and delete access scoped safely."
              />
              <AboutItem
                number="03"
                title="Designed with care"
                text="A calm, refined interface that keeps the focus on meaningful work."
              />
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="bg-[#EAE3DC] px-5 py-24">
        <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7B1D20]">
              Let's get started
            </p>
            <h2 className="editorial mt-4 text-5xl leading-tight sm:text-6xl">
              Good work starts
              <span className="block italic text-[#7B1D20]">with a new perspective.</span>
            </h2>
            <p className="mt-6 max-w-md text-sm leading-8 text-[#746967]">
              Bring your people, tasks, and teams together in one modern workspace.
            </p>
          </div>

          <Card className="rounded-3xl border border-[#D5CBC3] bg-white shadow-md">
            <CardContent className="p-8 sm:p-10">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7B1D20]/10 text-[#7B1D20]">
                <Sparkles size={24} />
              </div>

              <h3 className="editorial mt-6 text-4xl">Ready to begin?</h3>
              <p className="mt-3 text-sm leading-7 text-[#746967]">
                Create your account or sign in to access your workspace.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Button
                  asChild
                  className="h-12 gap-2 rounded-xl bg-[#7B1D20] px-7 text-sm font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#5D1518]"
                >
                  <Link to="/register">
                    Create your account <ArrowUpRight size={17} />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-12 rounded-xl border-[#D5CBC3] px-6 text-sm font-medium text-[#292323] hover:border-[#7B1D20] hover:text-[#7B1D20]"
                >
                  <Link to="/login">Sign in</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#241D1E] py-10 text-[#F0EBE5]">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="flex flex-col justify-between gap-8 border-b border-[#514147] pb-8 sm:flex-row sm:items-center">
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7B1D20]">
                <Sparkles size={19} />
              </div>
              <span className="text-lg font-semibold">
                PulseWorks <span className="text-[#D99AA8]">AI</span>
              </span>
            </Link>

            <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-[#C5B8B0]">
              <a href="#home" className="hover:text-white">Home</a>
              <a href="#workspace" className="hover:text-white">Workspace</a>
              <a href="#features" className="hover:text-white">Features</a>
              <a href="#about" className="hover:text-white">About</a>
              <a href="#security" className="hover:text-white">Security</a>
              <Link to="/login" className="hover:text-white">Login</Link>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 pt-6 text-xs text-[#9F9190] sm:flex-row">
            <p>© 2026 PulseWorks AI. Built for meaningful work.</p>
            <p>Projects. People. Possibilities.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}

/* REUSABLE COMPONENTS */

function Feature({ icon, number, title, description }) {
  return (
    <Card className="group rounded-2xl border border-[#D5CBC3] bg-white shadow-2xs transition duration-300 hover:-translate-y-1 hover:border-[#7B1D20]/40 hover:shadow-md">
      <CardContent className="p-7">
        <div className="flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#7B1D20]/10 text-[#7B1D20] transition group-hover:bg-[#7B1D20] group-hover:text-white">
            {icon}
          </div>
          <span className="text-xs font-semibold tracking-widest text-[#9A8882]">
            {number}
          </span>
        </div>

        <h3 className="editorial mt-6 text-2xl text-[#292323]">{title}</h3>
        <p className="mt-3 text-sm leading-7 text-[#746967]">{description}</p>
      </CardContent>
    </Card>
  );
}

function AssistantFeature({ title, description }) {
  return (
    <div className="flex gap-4 border-b border-[#514147] pb-5">
      <div className="mt-1 text-[#D99AA8]">
        <Sparkles size={18} />
      </div>
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="mt-1.5 text-xs leading-6 text-[#C5B8B0]">{description}</p>
      </div>
    </div>
  );
}

function AboutItem({ number, title, text }) {
  return (
    <div className="flex gap-5">
      <span className="pt-2 text-xs font-semibold text-[#7B1D20]">{number}</span>
      <div>
        <h3 className="editorial text-2xl">{title}</h3>
        <p className="mt-2.5 text-sm leading-7 text-[#746967]">{text}</p>
      </div>
    </div>
  );
}

function SecurityItem({ text }) {
  return (
    <div className="flex min-h-[64px] items-center gap-3 rounded-xl border border-[#E5DDD5] bg-[#FAF7F4] p-4 text-xs font-medium text-[#443532]">
      <Check size={16} className="shrink-0 text-[#7B1D20]" />
      {text}
    </div>
  );
}

export default LandingPages;
