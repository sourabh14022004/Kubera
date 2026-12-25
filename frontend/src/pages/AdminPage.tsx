
import { Link } from "react-router";
import {
  ArrowUpRight,
  Boxes,
  ClipboardList,
  History,
  MapPin,
  Package,
  Settings,
  ShieldCheck,
  Tags,
  Users,
} from "lucide-react";
import { useAuth } from "../context/auth-context";

const adminSections = [
  {
    title: "Member Overview",
    description:
      "View existing borrower information and member activity.",
    path: "/members",
    icon: Users,
    status: "Available",
  },
  {
    title: "Inventory Management",
    description:
      "Manage components, quantities, stock operations and assets.",
    path: "/inventory",
    icon: Package,
    status: "Available",
  },
  {
    title: "Storage Administration",
    description:
      "Configure racks, drawers and physical inventory locations.",
    path: "/storage",
    icon: MapPin,
    status: "Available",
  },
  {
    title: "Category Management",
    description:
      "Create, update, activate and deactivate component categories.",
    path: "/categories",
    icon: Tags,
    status: "Available",
  },
  {
    title: "Assets & Loans",
    description:
      "Monitor borrowing, returns, serialized assets and outstanding loans.",
    path: "/loans",
    icon: Boxes,
    status: "Available",
  },
  {
    title: "Activity & Audit Log",
    description:
      "Review inventory movements and operational history.",
    path: "/activity",
    icon: History,
    status: "Available",
  },
  {
    title: "System Settings",
    description:
      "Review your Kubera profile, permissions and backend connectivity.",
    path: "/settings",
    icon: Settings,
    status: "Available",
  },
];

function AdminPage() {
  const { user, isSuperAdmin } = useAuth();

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div>
        <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
          <ShieldCheck size={17} />
          Administration
        </div>

        <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Administrative Workspace
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage Kubera operations and administrative activities from
              one place.
            </p>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
            <ShieldCheck size={14} />
            {isSuperAdmin ? "Super Admin" : "Admin"}
          </span>
        </div>
      </div>

      {/* Current account */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
          Signed in account
        </p>

        <div className="mt-3 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
            {user?.name?.charAt(0).toUpperCase() ?? "A"}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {user?.name}
            </p>
            <p className="truncate text-xs text-slate-500">
              {user?.email}
            </p>
          </div>
        </div>
      </section>

      {/* Administrative shortcuts */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Administrative Operations
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Access the management areas of your robotics club.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {adminSections.map((section) => {
            const Icon = section.icon;

            return (
              <Link
                key={section.path}
                to={section.path}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition group-hover:bg-blue-50 group-hover:text-blue-600">
                    <Icon size={20} />
                  </div>

                  <ArrowUpRight
                    size={18}
                    className="text-slate-300 transition group-hover:text-blue-600"
                  />
                </div>

                <h3 className="mt-4 text-sm font-semibold text-slate-900">
                  {section.title}
                </h3>

                <p className="mt-2 min-h-10 text-xs leading-5 text-slate-500">
                  {section.description}
                </p>

                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {section.status}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Pending member and role management */}
      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <ClipboardList size={20} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Member & Role Management
              </h2>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                Coming next
              </span>
            </div>

            <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-600">
              A dedicated member directory, role assignment interface and
              administrative role history will be added after implementing
              the corresponding backend APIs.
            </p>

            {isSuperAdmin && (
              <p className="mt-3 text-xs font-medium text-blue-700">
                Super Admin controls for assigning and revoking Super Admin
                privileges will be available here.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default AdminPage;
