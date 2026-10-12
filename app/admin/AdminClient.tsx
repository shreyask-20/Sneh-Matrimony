"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import Button from "@/components/shared/Button";
import Badge from "@/components/shared/Badge";

type AdminUser = {
  id: string;
  displayId: string | null;
  name: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  emailVerified: string | null;
  phone: string | null;
  gender: string | null;
  profession: string | null;
  education: string | null;
  city: string | null;
  state: string | null;
  religion: string | null;
  bio: string | null;
  birthDate: string | null;
  maritalStatus: string | null;
  height: string | null;
  createdAt: string;
  deletedAt: string | null;
  isApproved: boolean;
  isPremium: boolean;
  premiumExpiresAt: string | null;
  profileVisible: boolean;
  roleName: "ADMIN" | "USER";
  photos: Array<{
    id: number;
    url: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    rejectionRemarks: string | null;
  }>;
};

type PaymentEntry = {
  id: string;
  plan: string;
  amountPaise: number;
  listAmountPaise: number;
  discountPercent: number;
  status: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  createdAt: string;
};

type PaymentUser = {
  user: { id: string; name: string | null; email: string | null; phone: string | null };
  currentPlan: string | null;
  currentSubscriptionExpiresAt: string | null;
  payments: PaymentEntry[];
};

const requiredProfileFields: Array<{
  key: keyof Pick<
    AdminUser,
    | "name"
    | "email"
    | "phone"
    | "gender"
    | "city"
    | "birthDate"
    | "profession"
    | "education"
    | "maritalStatus"
    | "height"
    | "bio"
  >;
  label: string;
}> = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "gender", label: "Gender" },
  { key: "city", label: "City" },
  { key: "birthDate", label: "Date of birth" },
  { key: "profession", label: "Profession" },
  { key: "education", label: "Education" },
  { key: "maritalStatus", label: "Marital status" },
  { key: "height", label: "Height" },
  { key: "bio", label: "Bio" },
];

function getMissingRequiredFields(user: AdminUser) {
  return requiredProfileFields
    .filter((field) => {
      const value = user[field.key];
      return typeof value === "string" ? value.trim().length === 0 : !value;
    })
    .map((field) => field.label);
}

const tabs = [
  { id: "queue", label: "Approval Queue" },
  { id: "users", label: "All Users" },
  { id: "payments", label: "Payments" },
  { id: "backups", label: "Backups" },
];

type BackupStatus = {
  id: number;
  exportedAt: string;
  fileName: string;
  userCount: number;
  counts: Record<string, number>;
  fileSizeBytes: number | null;
  status: string;
  admin: { id: string; name: string | null; email: string | null };
} | null;

export default function AdminClient({ initialTab }: { initialTab?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab = useMemo(() => {
    const value = tabParam ?? initialTab ?? "queue";
    return tabs.find((t) => t.id === value) ? value : "queue";
  }, [tabParam, initialTab]);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [allUsers, setAllUsers] = useState<AdminUser[]>([]);
  const [paymentUsers, setPaymentUsers] = useState<PaymentUser[]>([]);
  const [expandedUserIds, setExpandedUserIds] = useState<Set<string>>(new Set());
  const [expandedCardIds, setExpandedCardIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const   PAGE_SIZE = 5;
  const [totalRevenuePaise, setTotalRevenuePaise] = useState(0);
  const [paymentPlanFilter, setPaymentPlanFilter] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastBackup, setLastBackup] = useState<BackupStatus>(null);
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupDownloading, setBackupDownloading] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [religionFilter, setReligionFilter] = useState("");
  const [userFilter, setUserFilter] = useState<
    "all" | "pending" | "approved" | "visible" | "with-pending-photos"
  >("all");
  const [userSort, setUserSort] = useState<
    "needs-action" | "newest" | "name" | "pending-photos"
  >("needs-action");

  const buildQueryString = (status: "pending" | "all") => {
    const params = new URLSearchParams({ status });
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (genderFilter) params.set("gender", genderFilter);
    if (cityFilter) params.set("city", cityFilter);
    if (religionFilter) params.set("religion", religionFilter);
    return params.toString();
  };

  const fetchUsers = async (status: "pending" | "all") => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/users?${buildQueryString(status)}`);
      if (!response.ok) throw new Error("Failed to load users");
      const data = (await response.json()) as { users: AdminUser[] };
      if (status === "all") {
        setAllUsers(data.users);
      } else {
        setUsers(data.users);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const fetchPayments = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (paymentPlanFilter) params.set("plan", paymentPlanFilter);
      if (paymentStatusFilter) params.set("status", paymentStatusFilter);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      const response = await fetch(`/api/admin/payments?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to load payments");
      const data = await response.json() as { users: PaymentUser[]; totalRevenuePaise: number };
      setPaymentUsers(data.users);
      setTotalRevenuePaise(data.totalRevenuePaise);
      setExpandedUserIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load payments");
    } finally {
      setLoading(false);
    }
  };

  const fetchBackupStatus = async () => {
    setBackupLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/backup/status");
      if (!response.ok) throw new Error("Failed to load backup status");
      const data = (await response.json()) as { lastBackup: BackupStatus };
      setLastBackup(data.lastBackup);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load backup status");
    } finally {
      setBackupLoading(false);
    }
  };

  const handleBackupDownload = async () => {
    if (
      !window.confirm(
        "Download a full database backup? This file contains password hashes and personal data. Store it safely (laptop + Drive) and never share it."
      )
    )
      return;
    setBackupDownloading(true);
    setBackupMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/admin/backup/export");
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Backup download failed");
      }
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      const fileName = match?.[1] ?? `sneh-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setBackupMessage(`Downloaded ${fileName} (${(blob.size / 1024 / 1024).toFixed(2)} MB). Save it to laptop + Drive.`);
      await fetchBackupStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backup download failed");
    } finally {
      setBackupDownloading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "payments") {
      fetchPayments();
    } else if (activeTab === "backups") {
      fetchBackupStatus();
    } else {
      fetchUsers("all");
    }
  }, [activeTab]);

  // Refetch when server-side filters change (debounced)
  useEffect(() => {
    setPage(1);
    setExpandedCardIds(new Set());
    const timer = setTimeout(() => {
      if (activeTab === "payments") {
        fetchPayments();
      } else {
        fetchUsers("all");
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, genderFilter, cityFilter, religionFilter, paymentPlanFilter, paymentStatusFilter, activeTab]);

  useEffect(() => {
    setPage(1);
    setExpandedCardIds(new Set());
    if (activeTab !== "payments" && activeTab !== "backups") {
      if (pendingKpiNav.current) {
        setUserFilter(pendingKpiNav.current.userFilter);
        pendingKpiNav.current = null;
      } else {
        setUserFilter(activeTab === "queue" ? "pending" : "all");
      }
    }
  }, [activeTab]);

  const setTab = (next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next);
    router.push(`/admin?${params.toString()}`);
  };

  type KpiTarget = {
    tab: string;
    userFilter: "all" | "pending" | "approved" | "visible" | "with-pending-photos";
    gender: string;
  };

  // Holds KPI-requested filters across the tab navigation so the
  // activeTab effect above applies them instead of resetting to defaults.
  const pendingKpiNav = useRef<{ userFilter: KpiTarget["userFilter"]; gender: string } | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const handleKpiClick = (target: KpiTarget) => {
    setSearchQuery("");
    setCityFilter("");
    setReligionFilter("");
    setGenderFilter(target.gender);
    if (activeTab === target.tab) {
      // Already on the target tab — the activeTab effect won't rerun,
      // so apply the filters directly.
      pendingKpiNav.current = null;
      setUserFilter(target.userFilter);
      setPage(1);
    } else {
      pendingKpiNav.current = { userFilter: target.userFilter, gender: target.gender };
      setTab(target.tab);
    }
    // Bring the filtered list into view after navigation.
    window.setTimeout(() => {
      listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const updateUser = async (
    id: string,
    payload: Partial<{
      decision: "APPROVED" | "REJECTED" | "BLOCKED";
      remarks: string;
      profileVisible: boolean;
      roleName: "ADMIN" | "USER";
    }>
  ) => {
    // Optimistic update — apply change immediately to local state
    const prevAllUsers = allUsers;
    setAllUsers((prev) =>
      prev.map((u) => {
        if (u.id !== id) return u;
        const next = { ...u };
        if (payload.profileVisible !== undefined) next.profileVisible = payload.profileVisible;
        if (payload.roleName) next.roleName = payload.roleName;
        if (payload.decision === "APPROVED") next.isApproved = true;
        if (payload.decision === "REJECTED" || payload.decision === "BLOCKED") next.isApproved = false;
        return next;
      })
    );
    setError(null);
    try {
      const response = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Failed to update user");
      }
    } catch (err) {
      // Revert on failure
      setAllUsers(prevAllUsers);
      setError(err instanceof Error ? err.message : "Failed to update user");
    }
  };

  const handleDecision = async (
    user: AdminUser,
    decision: "APPROVED" | "REJECTED" | "BLOCKED"
  ) => {
    if (decision === "APPROVED") {
      await updateUser(user.id, { decision });
      return;
    }

    const remarks = window.prompt(
      decision === "REJECTED"
        ? "Add a rejection reason for the member record:"
        : "Add a reason for blocking this profile:"
    );

    if (remarks === null) return;

    const trimmedRemarks = remarks.trim();
    if (!trimmedRemarks) {
      window.alert("A remark is required for this action.");
      return;
    }

    await updateUser(user.id, { decision, remarks: trimmedRemarks });
  };

  const handleRoleChange = async (user: AdminUser, nextRole: "ADMIN" | "USER") => {
    if (user.roleName === nextRole) return;

    const confirmMessage =
      nextRole === "ADMIN"
        ? `Promote ${user.name ?? user.email ?? user.id} to admin?`
        : `Demote ${user.name ?? user.email ?? user.id} to user?`;

    if (!window.confirm(confirmMessage)) return;

    await updateUser(user.id, { roleName: nextRole });
  };

  const updatePhoto = async (
    photoId: number,
    status: "APPROVED" | "REJECTED",
    remarks?: string
  ) => {
    // Optimistic update — flip photo status immediately
    const prevAllUsers = allUsers;
    setAllUsers((prev) =>
      prev.map((u) => ({
        ...u,
        photos: u.photos.map((p) =>
          p.id === photoId
            ? { ...p, status, rejectionRemarks: remarks ?? p.rejectionRemarks }
            : p
        ),
      }))
    );
    setError(null);
    try {
      const response = await fetch(`/api/admin/photos/${photoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, remarks }),
      });
      if (!response.ok) throw new Error("Failed to update photo");
    } catch (err) {
      // Revert on failure
      setAllUsers(prevAllUsers);
      setError(err instanceof Error ? err.message : "Failed to update photo");
    }
  };

  const softDeleteUser = async (user: AdminUser) => {
    if (!window.confirm(`Soft-delete ${user.name ?? user.email ?? user.id}? They will be hidden and cannot sign in, but data is preserved.`)) return;
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${user.id}/delete`, { method: "POST" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Failed to delete user");
      }
      // Remove from current list
      setAllUsers((prev) => prev.filter((u) => u.id !== user.id));
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete user");
    }
  };

  const memberUsers = allUsers.filter((user) => user.roleName === "USER");
  const adminUsers = allUsers.filter((user) => user.roleName === "ADMIN");
  const pendingUsers = memberUsers.filter((user) => !user.isApproved);
  const approvedUsers = memberUsers.filter((user) => user.isApproved);
  const visibleUsers = memberUsers.filter((user) => user.profileVisible);
  const baseUsers = activeTab === "queue" ? memberUsers : allUsers;
  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredUsers = useMemo(() => {
    return baseUsers.filter((user) => {
      const pendingPhotoCount = user.photos.filter(
        (photo) => photo.status === "PENDING"
      ).length;

      const matchesSearch =
        normalizedSearch.length === 0 ||
        [
          user.name,
          user.firstName,
          user.lastName,
          user.email,
          user.phone,
          user.city,
          user.state,
          user.gender,
        ]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(normalizedSearch));

      const matchesFilter =
        userFilter === "all" ||
        (userFilter === "pending" && !user.isApproved) ||
        (userFilter === "approved" && user.isApproved) ||
        (userFilter === "visible" && user.profileVisible) ||
        (userFilter === "with-pending-photos" && pendingPhotoCount > 0);

      return matchesSearch && matchesFilter;
    });
  }, [baseUsers, normalizedSearch, userFilter]);

  const sortedUsers = useMemo(() => {
    const pendingPhotoCount = (user: AdminUser) =>
      user.photos.filter((photo) => photo.status === "PENDING").length;

    const needsActionScore = (user: AdminUser) => {
      const primaryStatus = user.photos[0]?.status;
      return (
        (!user.isApproved ? 80 : 0) +
        (primaryStatus === "PENDING" ? 50 : 0) +
        (!primaryStatus ? 35 : 0) +
        (primaryStatus === "REJECTED" ? 30 : 0) +
        pendingPhotoCount(user) * 12 +
        (!user.bio?.trim() ? 4 : 0)
      );
    };

    return [...filteredUsers].sort((a, b) => {
      if (userSort === "name") {
        const aName = a.name ?? `${a.firstName ?? ""} ${a.lastName ?? ""}`.trim();
        const bName = b.name ?? `${b.firstName ?? ""} ${b.lastName ?? ""}`.trim();
        return aName.localeCompare(bName);
      }

      if (userSort === "pending-photos") {
        const photoDelta = pendingPhotoCount(b) - pendingPhotoCount(a);
        if (photoDelta !== 0) return photoDelta;
      }

      if (userSort === "needs-action") {
        const scoreDelta = needsActionScore(b) - needsActionScore(a);
        if (scoreDelta !== 0) return scoreDelta;
      }

      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [filteredUsers, userSort]);

  const pendingPhotoUsers = memberUsers.filter((user) =>
    user.photos.some((photo) => photo.status === "PENDING")
  ).length;

  const isEmptyState =
    !loading &&
    filteredUsers.length === 0;

  const totalPages = Math.max(1, Math.ceil(sortedUsers.length / PAGE_SIZE));
  const paginatedUsers = sortedUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleCard = (id: string) => {
    setExpandedCardIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedCardIds(new Set(sortedUsers.map((u) => u.id)));
  };

  const collapseAll = () => {
    setExpandedCardIds(new Set());
  };

  return (
    <div className="min-h-screen bg-[#fbf6f8] pb-6 dark:bg-slate-950">
      <div className="grid w-full gap-4 px-2 py-3 sm:px-4 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-6 lg:px-6 xl:px-8">
        <aside className="h-fit rounded-2xl border border-brand-100/60 bg-white p-4 text-sm text-slate-700 shadow-[0_14px_30px_rgba(127,16,62,0.08)] dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200 sm:rounded-3xl sm:p-5 lg:sticky lg:top-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-600 text-sm font-semibold text-white">
              SM
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-brand-400">
                Admin
              </p>
              <p className="font-semibold text-slate-900 dark:text-white">
                Dashboard
              </p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 text-xs sm:text-sm lg:flex lg:flex-col">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTab(tab.id)}
                className={`rounded-2xl px-3 py-2 text-left transition ${
                  activeTab === tab.id
                    ? "bg-brand-600 text-white shadow-sm"
                    : "hover:bg-brand-50/70 dark:hover:bg-white/10"
                }`}
                type="button"
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="mt-8 rounded-2xl border border-brand-100/60 bg-brand-50/60 p-4 text-xs text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
            Only admins can access this space.
          </div>
        </aside>

        <section className="flex min-h-0 flex-col gap-4 lg:min-h-[calc(100vh-3rem)]">
          <div className="rounded-2xl border border-brand-100/60 bg-white px-4 py-4 shadow-[0_12px_30px_rgba(127,16,62,0.08)] dark:border-white/10 dark:bg-slate-900/70 sm:rounded-3xl sm:px-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 shrink-0">
                <p className="text-xs uppercase tracking-[0.2em] text-brand-400">
                  {tabs.find((tab) => tab.id === activeTab)?.label}
                </p>
                <h1 className="font-serif text-2xl text-slate-900 dark:text-white">
                  Welcome back, Admin
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-brand-100/60 bg-white px-3 py-2 text-sm text-slate-500 dark:border-white/10 dark:bg-slate-950 dark:text-slate-300 w-44">
                  <span className="shrink-0 text-xs">Search</span>
                  <input
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    placeholder="Name, email"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                  />
                </div>
                {/* Server-side filter dropdowns */}
                {activeTab === "payments" ? (
                  <>
                    <select
                      className="rounded-2xl border border-brand-100/60 bg-white px-3 py-2 text-xs text-slate-600 dark:border-white/10 dark:bg-slate-950 dark:text-slate-300"
                      value={paymentPlanFilter}
                      onChange={(e) => setPaymentPlanFilter(e.target.value)}
                    >
                      <option value="">All plans</option>
                      <option value="SILVER">Silver</option>
                      <option value="GOLD">Gold</option>
                      <option value="PLATINUM">Platinum</option>
                    </select>
                    <select
                      className="rounded-2xl border border-brand-100/60 bg-white px-3 py-2 text-xs text-slate-600 dark:border-white/10 dark:bg-slate-950 dark:text-slate-300"
                      value={paymentStatusFilter}
                      onChange={(e) => setPaymentStatusFilter(e.target.value)}
                    >
                      <option value="">All statuses</option>
                      <option value="PAID">Paid</option>
                      <option value="CREATED">Cancelled / Abandoned</option>
                      <option value="FAILED">Failed</option>
                    </select>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1 rounded-2xl border border-brand-100/60 bg-white p-0.5 dark:border-white/10 dark:bg-slate-950">
                      {[
                        { id: "", label: "All" },
                        { id: "male", label: "Male" },
                        { id: "female", label: "Female" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setGenderFilter(opt.id)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                            genderFilter === opt.id
                              ? "bg-brand-600 text-white shadow-sm"
                              : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <input
                      className="rounded-2xl border border-brand-100/60 bg-white px-3 py-2 text-xs text-slate-600 outline-none dark:border-white/10 dark:bg-slate-950 dark:text-slate-300 w-24"
                      placeholder="City"
                      value={cityFilter}
                      onChange={(e) => setCityFilter(e.target.value)}
                    />
                    <input
                      className="rounded-2xl border border-brand-100/60 bg-white px-3 py-2 text-xs text-slate-600 outline-none dark:border-white/10 dark:bg-slate-950 dark:text-slate-300 w-24"
                      placeholder="Religion"
                      value={religionFilter}
                      onChange={(e) => setReligionFilter(e.target.value)}
                    />
                  </>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (activeTab === "payments") { fetchPayments(); }
                    else if (activeTab === "backups") { fetchBackupStatus(); }
                    else { fetchUsers("all"); }
                  }}
                >
                  Refresh
                </Button>
                <Button
                  size="sm"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                >
                  Sign out
                </Button>
              </div>
            </div>
          </div>
          {activeTab === "backups" ? (
            <div className="rounded-2xl border border-brand-100/60 bg-white p-4 shadow-[0_10px_24px_rgba(127,16,62,0.06)] dark:border-white/10 dark:bg-slate-900/70 sm:p-5">
              <p className="text-[11px] uppercase tracking-[0.06em] text-slate-400 dark:text-slate-500">
                Weekly database backup
              </p>
              <h2 className="mt-1 font-serif text-xl text-slate-900 dark:text-white">
                Download full backup (single JSON)
              </h2>
              <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                Includes all profiles, interests, chats, payments and password hashes
                (needed for restore). Hashes are only inside the downloaded file —
                they are never displayed on screen. Store the file on your laptop +
                Drive, never share it. Use the existing forgot/reset password flow
                if a user needs a new password.
              </p>
              <div className="mt-3 rounded-2xl bg-brand-50/60 px-3 py-2 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300">
                {backupLoading ? (
                  "Checking last backup…"
                ) : lastBackup ? (
                  <>
                    Last backup:{" "}
                    <span className="font-semibold">
                      {new Date(lastBackup.exportedAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>{" "}
                    by {lastBackup.admin.name ?? lastBackup.admin.email ?? "admin"} ·{" "}
                    {lastBackup.userCount} users ·{" "}
                    {lastBackup.fileSizeBytes
                      ? `${(lastBackup.fileSizeBytes / 1024 / 1024).toFixed(2)} MB`
                      : lastBackup.fileName}
                  </>
                ) : (
                  "No backup downloaded yet. Please take one now."
                )}
              </div>
              {backupMessage ? (
                <p className="mt-2 text-xs text-green-600">{backupMessage}</p>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={handleBackupDownload}
                  disabled={backupDownloading}
                >
                  {backupDownloading ? "Preparing backup…" : "Download backup now"}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={fetchBackupStatus}
                  disabled={backupLoading}
                >
                  Refresh status
                </Button>
              </div>
            </div>
          ) : null}
          {activeTab === "payments" ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-brand-100/60 bg-white p-4 shadow-[0_10px_24px_rgba(127,16,62,0.06)] dark:border-white/10 dark:bg-slate-900/70">
                <p className="text-[11px] uppercase tracking-[0.06em] text-slate-400 dark:text-slate-500">Total Revenue</p>
                <p className="mt-1 text-[26px] font-semibold leading-none text-slate-900 dark:text-white">
                  {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(totalRevenuePaise / 100)}
                </p>
                <p className="mt-2 text-xs text-slate-400">All time</p>
              </div>
              <div className="rounded-2xl border border-brand-100/60 bg-white p-4 shadow-[0_10px_24px_rgba(127,16,62,0.06)] dark:border-white/10 dark:bg-slate-900/70">
                <p className="text-[11px] uppercase tracking-[0.06em] text-slate-400 dark:text-slate-500">Total Transactions</p>
                <p className="mt-1 text-[26px] font-semibold leading-none text-slate-900 dark:text-white">{paymentUsers.length}</p>
                <p className="mt-2 text-xs text-slate-400">Showing in current view</p>
              </div>
              <div className="rounded-2xl border border-brand-100/60 bg-white p-4 shadow-[0_10px_24px_rgba(127,16,62,0.06)] dark:border-white/10 dark:bg-slate-900/70">
                <p className="text-[11px] uppercase tracking-[0.06em] text-slate-400 dark:text-slate-500">Successful Payments</p>
                <p className="mt-1 text-[26px] font-semibold leading-none text-green-600">{paymentUsers.filter((u) => u.currentPlan).length}</p>
                <p className="mt-2 text-xs text-slate-400">Active subscribers in view</p>
              </div>
            </div>
          ) : activeTab !== "backups" ? (
            <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {[
              {
                label: "Total users",
                value: allUsers.length,
                icon: "👥",
                iconBg: "bg-violet-50 dark:bg-violet-500/10",
                iconColor: "text-violet-600 dark:text-violet-400",
                barColor: "bg-violet-500",
                target: { tab: "users", userFilter: "all", gender: "" } as KpiTarget,
                actionLabel: "View all users",
              },
              {
                label: "Awaiting approval",
                value: pendingUsers.length,
                icon: "🕐",
                iconBg: "bg-amber-50 dark:bg-amber-500/10",
                iconColor: "text-amber-600 dark:text-amber-400",
                barColor: "bg-amber-400",
                badge: pendingUsers.length > 0 ? "Needs review" : null,
                badgeStyle: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
                target: { tab: "queue", userFilter: "pending", gender: "" } as KpiTarget,
                actionLabel: "View approval queue",
              },
              {
                label: "Approved members",
                value: approvedUsers.length,
                icon: "✓",
                iconBg: "bg-green-50 dark:bg-green-500/10",
                iconColor: "text-green-600 dark:text-green-400",
                barColor: "bg-green-500",
                target: { tab: "users", userFilter: "approved", gender: "" } as KpiTarget,
                actionLabel: "View approved members",
              },
              {
                label: "Male profiles",
                value: memberUsers.filter((u) => u.gender?.toLowerCase() === "male").length,
                icon: "♂",
                iconBg: "bg-blue-50 dark:bg-blue-500/10",
                iconColor: "text-blue-600 dark:text-blue-400",
                barColor: "bg-blue-500",
                target: { tab: "users", userFilter: "all", gender: "male" } as KpiTarget,
                actionLabel: "View male profiles",
              },
              {
                label: "Female profiles",
                value: memberUsers.filter((u) => u.gender?.toLowerCase() === "female").length,
                icon: "♀",
                iconBg: "bg-pink-50 dark:bg-pink-500/10",
                iconColor: "text-pink-600 dark:text-pink-400",
                barColor: "bg-pink-500",
                target: { tab: "users", userFilter: "all", gender: "female" } as KpiTarget,
                actionLabel: "View female profiles",
              },
            ].map((card) => {
              return (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => handleKpiClick(card.target)}
                  aria-label={card.actionLabel}
                  title={card.actionLabel}
                  className="w-full rounded-2xl border border-brand-100/60 bg-white p-4 text-left shadow-[0_10px_24px_rgba(127,16,62,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_32px_rgba(127,16,62,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 dark:border-white/10 dark:bg-slate-900/70 dark:focus-visible:outline-brand-400"
                >
                  <div className={`flex h-8 w-8 items-center justify-center rounded-xl text-sm ${card.iconBg} ${card.iconColor} mb-3`}>
                    {card.icon}
                  </div>
                  <p className="text-[11px] uppercase tracking-[0.06em] text-slate-400 dark:text-slate-500">
                    {card.label}
                  </p>
                  <p className="mt-1 text-[26px] font-semibold leading-none text-slate-900 dark:text-white">
                    {card.value}
                  </p>
                  {"badge" in card && card.badge ? (
                    <span className={`mt-3 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${card.badgeStyle}`}>
                      {card.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          ) : null}
          {activeTab !== "backups" ? (
          <div ref={listRef} className="flex min-h-[420px] flex-1 scroll-mt-4 flex-col rounded-2xl border border-brand-100/60 bg-white p-3 shadow-[0_12px_30px_rgba(127,16,62,0.08)] dark:border-white/10 dark:bg-slate-900/70 sm:rounded-3xl sm:p-5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <h2 className="font-serif text-xl text-slate-900 dark:text-white">
                {activeTab === "payments" ? "Payments" : "User Approvals"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                {activeTab === "payments"
                  ? `${paymentUsers.length} user${paymentUsers.length === 1 ? "" : "s"} with payments`
                  : `${sortedUsers.length} profile${sortedUsers.length === 1 ? "" : "s"} in this view`}
              </p>
            </div>

            {activeTab !== "payments" ? (
              <div className="mt-4 grid gap-3 lg:flex lg:flex-wrap lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: "all", label: "All", count: baseUsers.length },
                  { id: "pending", label: "Pending", count: pendingUsers.length },
                  { id: "approved", label: "Approved", count: approvedUsers.length },
                  { id: "visible", label: "Visible", count: visibleUsers.length },
                  {
                    id: "with-pending-photos",
                    label: "Pending Photos",
                    count: pendingPhotoUsers,
                  },
                ].map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() =>
                      setUserFilter(
                        filter.id as
                          | "all"
                          | "pending"
                          | "approved"
                          | "visible"
                          | "with-pending-photos"
                      )
                    }
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      userFilter === filter.id
                        ? "bg-brand-600 text-white"
                        : "border border-brand-100 bg-brand-50/60 text-slate-600 hover:bg-brand-100/70 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                    }`}
                  >
                    {filter.label} · {filter.count}
                  </button>
                ))}
                </div>
                <label className="flex w-full items-center justify-between gap-2 rounded-2xl border border-brand-100 bg-brand-50/50 px-3 py-2 text-xs text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 sm:w-auto">
                  Sort
                  <select
                    className="bg-transparent text-xs font-medium text-slate-700 outline-none dark:text-slate-100"
                    value={userSort}
                    onChange={(event) =>
                      setUserSort(
                        event.target.value as
                          | "needs-action"
                          | "newest"
                          | "name"
                          | "pending-photos"
                      )
                    }
                  >
                    <option value="needs-action">Needs action first</option>
                    <option value="pending-photos">Pending photos first</option>
                    <option value="newest">Newest first</option>
                    <option value="name">Name A-Z</option>
                  </select>
                </label>
              </div>
            ) : null}

            {error ? (
              <p className="mt-4 text-sm text-red-500">{error}</p>
            ) : null}

            {loading ? (
              <div className="flex flex-1 items-center justify-center">
                <p className="text-sm text-slate-500">Loading...</p>
              </div>
            ) : null}

            {!loading && activeTab !== "payments" ? (
              <div className={`mt-6 ${isEmptyState ? "flex flex-1" : "space-y-3"}`}>
                {filteredUsers.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-3xl border border-dashed border-brand-100 bg-brand-50/40 px-6 py-14 text-center dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="max-w-md">
                      <p className="text-xs uppercase tracking-[0.2em] text-brand-400">
                        Approval Queue
                      </p>
                      <h3 className="mt-3 font-serif text-2xl text-slate-900 dark:text-white">
                        No users match this view
                      </h3>
                      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                        Try clearing the search or changing the filter. New registrations
                        will appear here for review, approval, and photo moderation.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-400">
                        Showing {Math.min((page - 1) * PAGE_SIZE + 1, sortedUsers.length)}–{Math.min(page * PAGE_SIZE, sortedUsers.length)} of {sortedUsers.length}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={expandAll}
                          className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 dark:hover:bg-white/10"
                        >
                          Expand all
                        </button>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <button
                          type="button"
                          onClick={collapseAll}
                          className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 dark:hover:bg-white/10"
                        >
                          Collapse all
                        </button>
                      </div>
                    </div>
                    {paginatedUsers.map((user, index) => {
                      const globalIndex = (page - 1) * PAGE_SIZE + index;
                      const primaryPhoto = user.photos[0] ?? null;
                      const primaryPhotoApproved =
                        primaryPhoto?.status === "APPROVED";
                      const primaryPhotoPending =
                        primaryPhoto?.status === "PENDING";
                      const primaryPhotoRejected =
                        primaryPhoto?.status === "REJECTED";
                      const needsPrimaryPhotoApproval =
                        user.roleName === "USER" && !primaryPhotoApproved;
                      const approvalHelpText = !primaryPhoto
                        ? "Upload a primary photo before approving this member."
                        : primaryPhotoPending
                        ? "Approve the primary photo first, then approve the member."
                        : primaryPhotoRejected
                        ? "This member needs a new approved primary photo before profile approval."
                        : null;
                      const pendingPhotoCount = user.photos.filter(
                        (photo) => photo.status === "PENDING"
                      ).length;
                      const rejectedPhotoCount = user.photos.filter(
                        (photo) => photo.status === "REJECTED"
                      ).length;
                      const missingRequiredFields = getMissingRequiredFields(user);
                      const requiredProfileComplete =
                        missingRequiredFields.length === 0;
                      const emailVerified = Boolean(user.emailVerified);
                      const noRejectedPhotos = rejectedPhotoCount === 0;
                      const approvalChecklist = [
                        {
                          label: "Primary photo approved",
                          complete: primaryPhotoApproved,
                          detail: primaryPhoto
                            ? primaryPhoto.status.toLowerCase()
                            : "missing",
                        },
                        {
                          label: "Required profile fields complete",
                          complete: requiredProfileComplete,
                          detail: requiredProfileComplete
                            ? "complete"
                            : `Missing ${missingRequiredFields.length}`,
                        },
                        {
                          label: "Email verified",
                          complete: emailVerified,
                          detail: emailVerified ? "verified" : "not verified",
                        },
                        {
                          label: "No rejected photos",
                          complete: noRejectedPhotos,
                          detail: noRejectedPhotos
                            ? "clear"
                            : `${rejectedPhotoCount} rejected`,
                        },
                      ];
                      const profileReadyForApproval = approvalChecklist.every(
                        (item) => item.complete
                      );
                      const approvalButtonLabel = !primaryPhotoApproved
                        ? "Approve primary photo first"
                        : !requiredProfileComplete
                        ? "Complete required fields first"
                        : !emailVerified
                        ? "Verify email first"
                        : !noRejectedPhotos
                        ? "Resolve rejected photos first"
                        : "Approve member";

                      const isExpanded = expandedCardIds.has(user.id);

                      return (
                        <div
                          key={user.id}
                          className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm text-slate-700 shadow-sm dark:border-white/10 dark:bg-slate-950 dark:text-slate-200"
                        >
                          <button
                            type="button"
                            onClick={() => toggleCard(user.id)}
                            className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-white/5 sm:px-5"
                          >
                            <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 px-2 text-[11px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-300">
                              {globalIndex + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate font-semibold text-slate-900 dark:text-white">
                                  {user.name ??
                                    (`${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() ||
                                      "Unnamed")}
                                </p>
                                <Badge
                                  label={user.isApproved ? "Approved" : "Pending"}
                                  tone={user.isApproved ? "verified" : "neutral"}
                                />
                                {user.roleName === "ADMIN" ? (
                                  <Badge label="Admin" tone="premium" />
                                ) : null}
                                {user.profileVisible ? (
                                  <Badge label="Visible" tone="premium" />
                                ) : null}
                                {user.isPremium ? (
                                  <Badge label="Premium" tone="premium" />
                                ) : null}
                                {pendingPhotoCount > 0 && (
                                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                                    {pendingPhotoCount} pending photo{pendingPhotoCount === 1 ? "" : "s"}
                                  </span>
                                )}
                                {missingRequiredFields.length > 0 && (
                                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600 dark:bg-red-500/10 dark:text-red-400">
                                    {missingRequiredFields.length} missing
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-xs text-slate-500">
                                {user.email ?? "No email"} • {user.phone ?? "No phone"} • {user.gender ?? "—"} • {[user.city, user.state].filter(Boolean).join(", ") || "—"}
                              </p>
                            </div>
                            <span className={`shrink-0 text-slate-400 transition-transform ${isExpanded ? "rotate-180" : ""}`}>
                              ▼
                            </span>
                          </button>

                          {isExpanded && (
                            <div className="grid gap-4 border-t border-slate-100 p-3 sm:p-4 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-5 dark:border-white/10">
                              <div className="min-w-0">
                                <div className="mt-3 grid gap-2 text-xs text-slate-500 sm:grid-cols-2 2xl:grid-cols-4">
                                  <div className="rounded-2xl bg-brand-50/60 px-3 py-2 dark:bg-white/5">
                                    <p className="text-[10px] uppercase tracking-[0.14em] text-brand-400">
                                      Profession
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700 dark:text-slate-200">
                                      {user.profession ?? "Not shared"}
                                    </p>
                                  </div>
                                  <div className="rounded-2xl bg-brand-50/60 px-3 py-2 dark:bg-white/5">
                                    <p className="text-[10px] uppercase tracking-[0.14em] text-brand-400">
                                      Education
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700 dark:text-slate-200">
                                      {user.education ?? "Not shared"}
                                    </p>
                                  </div>
                                  <div className="rounded-2xl bg-brand-50/60 px-3 py-2 dark:bg-white/5">
                                    <p className="text-[10px] uppercase tracking-[0.14em] text-brand-400">
                                      Marital Status
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700 dark:text-slate-200">
                                      {user.maritalStatus ?? "Not shared"}
                                    </p>
                                  </div>
                                  <div className="rounded-2xl bg-brand-50/60 px-3 py-2 dark:bg-white/5">
                                    <p className="text-[10px] uppercase tracking-[0.14em] text-brand-400">
                                      Height
                                    </p>
                                    <p className="mt-1 font-medium text-slate-700 dark:text-slate-200">
                                      {user.height ?? "Not shared"}
                                    </p>
                                  </div>
                                </div>
                                <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
                                  {user.birthDate ? (
                                    <span>
                                      Born {new Date(user.birthDate).toLocaleDateString()}
                                    </span>
                                  ) : null}
                                  <span>ID: {user.displayId ?? user.id.slice(0, 8)}</span>
                                </div>
                                {!requiredProfileComplete ? (
                                  <p className="mt-2 break-words text-xs text-amber-700 dark:text-amber-200">
                                    Missing: {missingRequiredFields.join(", ")}
                                  </p>
                                ) : null}
                                <p className="mt-3 max-w-3xl rounded-2xl border border-brand-100/70 bg-brand-50/40 px-3 py-3 text-xs leading-6 text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300">
                                  {user.bio?.trim()
                                    ? user.bio
                                    : "No bio submitted yet. The member should complete this before public visibility for a stronger profile."}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-400">
                                  <span>
                                    Photos: {user.photos.length}
                                  </span>
                                  <span>
                                    Primary:{" "}
                                    {primaryPhoto
                                      ? primaryPhoto.status === "APPROVED"
                                        ? "Approved"
                                        : primaryPhoto.status === "REJECTED"
                                        ? "Rejected"
                                        : "Pending"
                                      : "Missing"}
                                  </span>
                                  <span>
                                    Pending: {pendingPhotoCount}
                                  </span>
                                  <span>
                                    Rejected: {rejectedPhotoCount}
                                  </span>
                                  <span>
                                    Created {new Date(user.createdAt).toLocaleDateString()}
                                  </span>
                                  <span>
                                    Email: {emailVerified ? "Verified" : "Not verified"}
                                  </span>
                                </div>
                                {approvalHelpText ? (
                                  <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
                                    {approvalHelpText}
                                  </p>
                                ) : null}
                                {user.photos.length > 0 ? (
                                  <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-white/[0.03] sm:p-4">
                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                      <p className="text-[11px] font-semibold uppercase text-slate-400">
                                        Photo review
                                      </p>
                                      <p className="text-xs text-slate-400">
                                        {pendingPhotoCount} pending, {rejectedPhotoCount} rejected
                                      </p>
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                                      {user.photos.map((photo) => {
                                        const photoApproved = photo.status === "APPROVED";

                                        return (
                                          <div
                                            key={photo.id}
                                            className="rounded-2xl border border-slate-200 bg-white p-2 text-xs text-slate-500 shadow-sm dark:border-white/10 dark:bg-slate-950"
                                          >
                                            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-slate-100 dark:bg-white/10">
                                              <img
                                                src={photo.url}
                                                alt="Uploaded"
                                                className="h-full w-full object-cover"
                                              />
                                              {photo.id === primaryPhoto?.id ? (
                                                <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur dark:bg-slate-950/85 dark:text-slate-100">
                                                  Primary
                                                </span>
                                              ) : null}
                                            </div>
                                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                              <span className="truncate">
                                                {photoApproved
                                                  ? "Approved"
                                                  : photo.status === "REJECTED"
                                                  ? "Rejected"
                                                  : "Pending"}
                                              </span>
                                              <div className="flex gap-1">
                                                <button
                                                  className="rounded-full border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10 dark:disabled:hover:bg-transparent"
                                                  type="button"
                                                  disabled={photoApproved}
                                                  onClick={() => updatePhoto(photo.id, "APPROVED")}
                                                >
                                                  Approve
                                                </button>
                                                <button
                                                  className="rounded-full border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10 dark:disabled:hover:bg-transparent"
                                                  type="button"
                                                  onClick={() => {
                                                    const remarks = window.prompt(
                                                      "Reason for rejection?"
                                                    );
                                                    if (remarks === null) return;
                                                    updatePhoto(photo.id, "REJECTED", remarks.trim());
                                                  }}
                                                >
                                                  Reject
                                                </button>
                                              </div>
                                            </div>
                                            {photo.rejectionRemarks ? (
                                              <p className="mt-2 text-xs text-slate-400">
                                                {photo.rejectionRemarks}
                                              </p>
                                            ) : null}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ) : (
                                  <p className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-xs text-slate-400 dark:border-white/10 dark:bg-white/[0.03]">
                                    No photos uploaded yet.
                                  </p>
                                )}
                              </div>
                              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-white/10 dark:bg-white/[0.03] sm:p-4">
                                <p className="text-[11px] font-semibold uppercase text-slate-400">
                                  Review actions
                                </p>
                                <div className="mt-4 grid gap-3">
                                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-950">
                                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                                      Approval checklist
                                    </p>
                                    <div className="grid gap-2.5">
                                      {approvalChecklist.map((item) => (
                                        <div
                                          key={item.label}
                                          className="flex flex-col items-start justify-between gap-2 rounded-xl bg-slate-50 px-3 py-3 text-xs dark:bg-white/[0.04] sm:flex-row sm:items-center sm:gap-3"
                                        >
                                          <span
                                            className={
                                              item.complete
                                                ? "min-w-0 font-medium leading-5 text-slate-700 dark:text-slate-200"
                                                : "min-w-0 font-medium leading-5 text-amber-700 dark:text-amber-200"
                                            }
                                          >
                                            {item.label}
                                          </span>
                                          <span
                                            className={
                                              item.complete
                                                ? "shrink-0 rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-700 dark:bg-green-500/10 dark:text-green-300"
                                                : "shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
                                            }
                                          >
                                            {item.complete ? "Pass" : item.detail}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                  <label className="flex items-center justify-between gap-2 text-xs text-slate-500">
                                    <span>Role</span>
                                    <select
                                      className="rounded-full border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 dark:border-white/10 dark:bg-slate-950 dark:text-slate-200"
                                      value={user.roleName}
                                      onChange={(event) =>
                                        handleRoleChange(
                                          user,
                                          event.target.value as "ADMIN" | "USER"
                                        )
                                      }
                                    >
                                      <option value="USER">User</option>
                                      <option value="ADMIN">Admin</option>
                                    </select>
                                  </label>
                                {user.roleName === "USER" ? (
                                  <>
                                    <label className="flex items-center justify-between gap-2 text-xs text-slate-500">
                                      <span>Visible profile</span>
                                      <input
                                        type="checkbox"
                                        checked={user.profileVisible}
                                        disabled={!user.isApproved || !primaryPhotoApproved}
                                        title={
                                          !user.isApproved
                                            ? "Approve the member first"
                                            : !primaryPhotoApproved
                                              ? "Approve the primary photo first"
                                              : undefined
                                        }
                                        onChange={(event) =>
                                          updateUser(user.id, {
                                            profileVisible: event.target.checked,
                                          })
                                        }
                                      />
                                    </label>
                                    <Button
                                      size="sm"
                                      className="w-full justify-center"
                                      disabled={user.isApproved || !profileReadyForApproval}
                                      onClick={() => handleDecision(user, "APPROVED")}
                                    >
                                      {approvalButtonLabel}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      className="w-full justify-center"
                                      onClick={() => handleDecision(user, "REJECTED")}
                                    >
                                      Reject
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="w-full justify-center"
                                      onClick={() => handleDecision(user, "BLOCKED")}
                                    >
                                      Block
                                    </Button>
                                    <button
                                      type="button"
                                      onClick={() => softDeleteUser(user)}
                                      className="w-full rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-100 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
                                    >
                                      Delete
                                    </button>
                                  </>
                                ) : (
                                  <span className="text-xs text-slate-400">
                                    Admin accounts are not part of the approval queue.
                                  </span>
                                )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-center gap-2 pt-4">
                        <button
                          type="button"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                        >
                          ← Prev
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1)
                          .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                          .reduce<(number | "...")[]>((acc, p, i, arr) => {
                            if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push("...");
                            acc.push(p);
                            return acc;
                          }, [])
                          .map((item, i) =>
                            item === "..." ? (
                              <span key={`ellipsis-${i}`} className="px-1 text-xs text-slate-400">
                                …
                              </span>
                            ) : (
                              <button
                                key={item}
                                type="button"
                                onClick={() => setPage(item)}
                                className={`min-w-[32px] rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                                  page === item
                                    ? "bg-brand-600 text-white shadow-sm"
                                    : "border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                                }`}
                              >
                                {item}
                              </button>
                            )
                          )}
                        <button
                          type="button"
                          disabled={page >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                        >
                          Next →
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : null}

            {!loading && activeTab === "payments" ? (
              <div className="mt-6 space-y-3">
                {paymentUsers.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-3xl border border-dashed border-brand-100 bg-brand-50/40 px-6 py-14 text-center dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="max-w-md">
                      <p className="text-xs uppercase tracking-[0.2em] text-brand-400">Payments</p>
                      <h3 className="mt-3 font-serif text-2xl text-slate-900 dark:text-white">No payments found</h3>
                      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                        {paymentPlanFilter || paymentStatusFilter || searchQuery ? "Try adjusting your filters." : "No payments have been made yet."}
                      </p>
                    </div>
                  </div>
                ) : (
                  paymentUsers.map((pu) => {
                    const isExpanded = expandedUserIds.has(pu.user.id);
                    const totalPaid = pu.payments.reduce((sum, p) => sum + (p.status === "PAID" ? p.amountPaise : 0), 0);
                    return (
                      <div
                        key={pu.user.id}
                        className="rounded-2xl border border-slate-200 bg-white text-sm text-slate-700 shadow-sm dark:border-white/10 dark:bg-slate-950 dark:text-slate-200"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const next = new Set(expandedUserIds);
                            if (isExpanded) next.delete(pu.user.id);
                            else next.add(pu.user.id);
                            setExpandedUserIds(next);
                          }}
                          className="flex w-full items-start justify-between gap-3 px-4 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-white/5"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-semibold text-slate-900 dark:text-white">
                                {pu.user.name ?? pu.user.email ?? "Unknown"}
                              </p>
                              {pu.currentPlan && (
                                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                                  {pu.currentPlan}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              {pu.user.email ?? "No email"} • {pu.user.phone ?? "No phone"}
                            </p>
                            {pu.currentSubscriptionExpiresAt && (
                              <p className="mt-0.5 text-xs text-slate-400">
                                Active until {new Date(pu.currentSubscriptionExpiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-4">
                            <div className="text-right">
                              <p className="font-semibold text-slate-900 dark:text-white">
                                {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(totalPaid / 100)}
                              </p>
                              <p className="text-xs text-slate-400">{pu.payments.length} payment{pu.payments.length === 1 ? "" : "s"}</p>
                            </div>
                            <span className={`text-slate-400 transition ${isExpanded ? "rotate-180" : ""}`}>▼</span>
                          </div>
                        </button>
                        {isExpanded && (
                          <div className="border-t border-slate-100 dark:border-white/10">
                            {pu.payments.map((payment) => (
                              <div key={payment.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-50 px-4 py-3 last:border-b-0 dark:border-white/5">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                      payment.status === "PAID"
                                        ? "bg-green-50 text-green-600 dark:bg-green-500/10 dark:text-green-400"
                                        : payment.status === "FAILED"
                                          ? "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"
                                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                    }`}>
                                      {payment.status === "CREATED" ? "Cancelled" : payment.status}
                                    </span>
                                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                                      {payment.plan}
                                    </span>
                                  </div>
                                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-400">
                                    <span>Order: {payment.razorpayOrderId}</span>
                                    {payment.razorpayPaymentId && <span>Payment: {payment.razorpayPaymentId}</span>}
                                    <span>{new Date(payment.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                                  </div>
                                </div>
                                <p className="shrink-0 font-medium text-slate-900 dark:text-white">
                                  {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(payment.amountPaise / 100)}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ) : null}
          </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
