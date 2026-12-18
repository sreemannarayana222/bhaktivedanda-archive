"use client";

import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  Database,
  Edit3,
  KeyRound,
  LogOut,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ArchiveEntry, EntryType, SynonymGroup } from "@/lib/types";
import { ENTRY_TYPE_STYLES } from "./EntryCard";

const IAST_CHARS = [
  "ā",
  "ī",
  "ū",
  "ṛ",
  "ṝ",
  "ḷ",
  "ṅ",
  "ñ",
  "ṭ",
  "ḍ",
  "ṇ",
  "ś",
  "ṣ",
  "ṁ",
  "ḥ",
  "Ā",
  "Ī",
  "Ū",
  "Ṛ",
  "Ś",
  "Ṣ",
  "—",
  "‘",
  "’",
  "“",
  "”",
];

interface FormState {
  entry_type: EntryType;
  source_title: string;
  source_reference: string;
  date_spoken: string;
  year: string;
  date_display: string;
  location: string;
  verse_text: string;
  verbatim_text: string;
  sanskrit_terms: string;
  topics: string;
  curator_notes: string;
}

const EMPTY_FORM: FormState = {
  entry_type: "purport",
  source_title: "",
  source_reference: "",
  date_spoken: "",
  year: "1972",
  date_display: "",
  location: "",
  verse_text: "",
  verbatim_text: "",
  sanskrit_terms: "",
  topics: "",
  curator_notes: "",
};

interface AdminWorkbenchProps {
  initialConfigured: boolean;
  initialAuthenticated: boolean;
  initialSupabaseConfigured: boolean;
  initialSupabaseAdminConfigured: boolean;
}

export function AdminWorkbench({
  initialConfigured,
  initialAuthenticated,
  initialSupabaseConfigured,
  initialSupabaseAdminConfigured,
}: AdminWorkbenchProps) {
  const [configured] = useState(initialConfigured);
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<"compose" | "manage" | "synonyms">(
    "compose"
  );

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [activeTextField, setActiveTextField] = useState<
    "verbatim_text" | "verse_text"
  >("verbatim_text");
  const verbatimRef = useRef<HTMLTextAreaElement | null>(null);
  const verseRef = useRef<HTMLTextAreaElement | null>(null);

  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  // Existing entries & synonyms
  const [entries, setEntries] = useState<ArchiveEntry[]>([]);
  const [entriesMode, setEntriesMode] = useState<"supabase" | "preview">(
    initialSupabaseAdminConfigured ? "supabase" : "preview"
  );
  const [manageSearch, setManageSearch] = useState("");
  const [synonyms, setSynonyms] = useState<SynonymGroup[]>([]);
  const [newCanonical, setNewCanonical] = useState("");
  const [newSynonyms, setNewSynonyms] = useState("");
  const [newSynDesc, setNewSynDesc] = useState("");
  const [synSaving, setSynSaving] = useState(false);

  async function refreshAdminData() {
    try {
      const [entriesRes, synRes] = await Promise.all([
        fetch("/api/admin/entries"),
        fetch("/api/admin/synonyms"),
      ]);
      if (entriesRes.ok) {
        const data = (await entriesRes.json()) as {
          entries: ArchiveEntry[];
          mode: "supabase" | "preview";
        };
        setEntries(data.entries);
        setEntriesMode(data.mode);
      }
      if (synRes.ok) {
        const data = (await synRes.json()) as { groups: SynonymGroup[] };
        setSynonyms(data.groups);
      }
    } catch {
      // ignore transient errors
    }
  }

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;

    void Promise.all([
      fetch("/api/admin/entries").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/synonyms").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([entriesData, synData]) => {
        if (cancelled) return;
        if (entriesData) {
          setEntries(entriesData.entries ?? []);
          setEntriesMode(entriesData.mode ?? "preview");
        }
        if (synData) {
          setSynonyms(synData.groups ?? []);
        }
      })
      .catch(() => {
        // ignore transient errors
      });

    return () => {
      cancelled = true;
    };
  }, [authenticated]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setAuthError(data.error ?? "Authentication failed.");
      } else {
        setAuthenticated(true);
        setPassword("");
      }
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setEntries([]);
  }

  function insertDiacritic(char: string) {
    const targetRef =
      activeTextField === "verse_text" ? verseRef.current : verbatimRef.current;
    const current = form[activeTextField];

    if (!targetRef) {
      setForm((prev) => ({
        ...prev,
        [activeTextField]: current + char,
      }));
      return;
    }

    const start = targetRef.selectionStart ?? current.length;
    const end = targetRef.selectionEnd ?? current.length;
    const nextValue = current.slice(0, start) + char + current.slice(end);

    setForm((prev) => ({
      ...prev,
      [activeTextField]: nextValue,
    }));

    requestAnimationFrame(() => {
      targetRef.focus();
      targetRef.setSelectionRange(start + char.length, start + char.length);
    });
  }

  function handleDateSpokenChange(val: string) {
    setForm((prev) => {
      const next = { ...prev, date_spoken: val };
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        const parsedYear = val.slice(0, 4);
        next.year = parsedYear;
        if (!prev.date_display || /^\w+ \d{1,2}, \d{4}$/.test(prev.date_display)) {
          const dt = new Date(`${val}T00:00:00`);
          if (!Number.isNaN(dt.getTime())) {
            next.date_display = dt.toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            });
          }
        }
      }
      return next;
    });
  }

  async function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    setSaveMessage(null);
    setSaving(true);

    try {
      const payload = {
        entry_type: form.entry_type,
        source_title: form.source_title,
        source_reference: form.source_reference,
        date_spoken: form.date_spoken || null,
        year: Number(form.year),
        date_display: form.date_display || form.year,
        location: form.location || null,
        verse_text: form.verse_text || null,
        verbatim_text: form.verbatim_text,
        sanskrit_terms: form.sanskrit_terms,
        topics: form.topics,
        curator_notes: form.curator_notes || null,
      };

      const url = editingId
        ? `/api/admin/entries/${editingId}`
        : "/api/admin/entries";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        entry?: ArchiveEntry;
        error?: string;
      };

      if (!res.ok) {
        setSaveMessage({
          type: "error",
          text: data.error ?? "Failed to save archival entry.",
        });
      } else {
        setSaveMessage({
          type: "success",
          text: editingId
            ? "Archival entry updated verbatim."
            : "New verbatim entry recorded in Supabase.",
        });
        setEditingId(null);
        setForm(EMPTY_FORM);
        await refreshAdminData();
      }
    } catch {
      setSaveMessage({
        type: "error",
        text: "Unexpected error while saving entry.",
      });
    } finally {
      setSaving(false);
    }
  }

  function startEditing(entry: ArchiveEntry) {
    setEditingId(entry.id);
    setForm({
      entry_type: entry.entry_type,
      source_title: entry.source_title,
      source_reference: entry.source_reference,
      date_spoken: entry.date_spoken ?? "",
      year: String(entry.year),
      date_display: entry.date_display,
      location: entry.location ?? "",
      verse_text: entry.verse_text ?? "",
      verbatim_text: entry.verbatim_text,
      sanskrit_terms: entry.sanskrit_terms.join(", "),
      topics: entry.topics.join(", "),
      curator_notes: entry.curator_notes ?? "",
    });
    setSaveMessage(null);
    setActiveTab("compose");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDeleteEntry(id: string) {
    if (!window.confirm("Permanently remove this archival record?")) return;
    const res = await fetch(`/api/admin/entries/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshAdminData();
    } else {
      const data = (await res.json()) as { error?: string };
      alert(data.error ?? "Could not delete entry.");
    }
  }

  async function handleAddSynonymGroup(e: React.FormEvent) {
    e.preventDefault();
    setSaveMessage(null);
    setSynSaving(true);
    try {
      const res = await fetch("/api/admin/synonyms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          canonical_term: newCanonical,
          synonyms: newSynonyms,
          description: newSynDesc,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setSaveMessage({
          type: "error",
          text: data.error ?? "Could not save synonym cluster.",
        });
      } else {
        setSaveMessage({
          type: "success",
          text: `Saved synonym cluster for "${newCanonical}".`,
        });
        setNewCanonical("");
        setNewSynonyms("");
        setNewSynDesc("");
        await refreshAdminData();
      }
    } finally {
      setSynSaving(false);
    }
  }

  // Unauthenticated / Lock Screen
  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-4 sm:px-6 py-16">
        <div className="rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] p-7 sm:p-8 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#e2c6a1] bg-[#fbf2e4] text-[#9e4711]">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-semibold text-[#1d1813]">
            Curator Workbench
          </h1>
          <p className="mt-1.5 text-sm text-[#5c5145]">
            Enter the archive curator password to transcribe, edit, or organize
            verbatim Prabhupāda quotes and purports.
          </p>

          {!configured ? (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Admin Password Not Configured</span>
              </div>
              <p>
                Set{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                  ADMIN_PASSWORD
                </code>{" "}
                in your{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                  .env.local
                </code>{" "}
                file and restart the Next.js server to unlock this console.
              </p>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1.5"
                >
                  Curator Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter ADMIN_PASSWORD"
                  className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3.5 py-2.5 text-sm text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
                />
              </div>

              {authError && (
                <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-xl bg-[#9e4711] py-2.5 text-sm font-semibold text-white hover:bg-[#7d360b] disabled:opacity-60 transition-colors"
              >
                {authLoading ? "Verifying..." : "Unlock Archive Workbench"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const filteredManageEntries = entries.filter((item) => {
    const q = manageSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.verbatim_text.toLowerCase().includes(q) ||
      item.source_title.toLowerCase().includes(q) ||
      item.source_reference.toLowerCase().includes(q) ||
      String(item.year).includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Top Admin Bar */}
      <section className="rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1d1813]">
              Archival Curator Console
            </h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                initialSupabaseAdminConfigured
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <Database className="h-3 w-3" />
              {initialSupabaseAdminConfigured
                ? "Supabase Write Ready"
                : "Supabase Service Key Missing"}
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#5c5145]">
            Exact verbatim transcription mode—line breaks, punctuation, and
            IAST diacritics are stored character-for-character.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-[#d6c5a9] bg-[#faf6ee] px-3.5 py-2 text-xs font-semibold text-[#4c4034] hover:border-[#9e4711] hover:text-[#9e4711] transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </section>

      {(!initialSupabaseConfigured || !initialSupabaseAdminConfigured) && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-xs text-amber-950 space-y-1.5">
          <p className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            Connect Supabase to Persist New Quotes &amp; Purports
          </p>
          <p>
            Add{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
              NEXT_PUBLIC_SUPABASE_URL
            </code>
            ,{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>
            , and{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
              SUPABASE_SERVICE_ROLE_KEY
            </code>{" "}
            to{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
              .env.local
            </code>
            , and execute{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
              supabase/schema.sql
            </code>{" "}
            +{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
              supabase/seed.sql
            </code>{" "}
            in your Supabase SQL Editor.
          </p>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("compose")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "compose"
              ? "bg-[#9e4711] text-white"
              : "border border-[#e4d9c5] bg-[#fffdf9] text-[#4c4034] hover:bg-[#f4e5d1]"
          }`}
        >
          <Plus className="h-4 w-4" />
          <span>{editingId ? "Edit Verbatim Entry" : "Add Verbatim Quote / Purport"}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("manage")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "manage"
              ? "bg-[#9e4711] text-white"
              : "border border-[#e4d9c5] bg-[#fffdf9] text-[#4c4034] hover:bg-[#f4e5d1]"
          }`}
        >
          <BookMarked className="h-4 w-4" />
          <span>Manage Entries ({entries.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("synonyms")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "synonyms"
              ? "bg-[#9e4711] text-white"
              : "border border-[#e4d9c5] bg-[#fffdf9] text-[#4c4034] hover:bg-[#f4e5d1]"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Synonym Lexicon ({synonyms.length})</span>
        </button>
      </div>

      {saveMessage && (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm ${
            saveMessage.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {saveMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{saveMessage.text}</span>
        </div>
      )}

      {/* TAB 1: COMPOSE / EDIT */}
      {activeTab === "compose" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
          <form
            onSubmit={handleSaveEntry}
            className="rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] p-6 space-y-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#1d1813]">
                {editingId ? "Edit Archival Record" : "Transcribe Verbatim Text"}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                  }}
                  className="text-xs font-medium text-[#8c3f12] underline underline-offset-4"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                  Entry Type *
                </label>
                <select
                  value={form.entry_type}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      entry_type: e.target.value as EntryType,
                    }))
                  }
                  className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:outline-hidden"
                >
                  <option value="purport">Purport</option>
                  <option value="quote">Quote</option>
                  <option value="lecture">Lecture</option>
                  <option value="letter">Letter</option>
                  <option value="conversation">Conversation</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, location: e.target.value }))
                  }
                  placeholder="e.g., Los Angeles, CA or Vrindavan"
                  className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                  Source Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.source_title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, source_title: e.target.value }))
                  }
                  placeholder="e.g., Bhagavad-gītā As It Is"
                  className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                  Exact Citation / Reference *
                </label>
                <input
                  type="text"
                  required
                  value={form.source_reference}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, source_reference: e.target.value }))
                  }
                  placeholder="e.g., BG 6.13–14, Purport"
                  className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                  Exact Date (Optional)
                </label>
                <input
                  type="date"
                  value={form.date_spoken}
                  onChange={(e) => handleDateSpokenChange(e.target.value)}
                  className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                  Timeline Year *
                </label>
                <input
                  type="number"
                  required
                  min={1896}
                  max={2100}
                  value={form.year}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, year: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm font-mono text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                  Display Date *
                </label>
                <input
                  type="text"
                  required
                  value={form.date_display}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, date_display: e.target.value }))
                  }
                  placeholder="e.g., 1972 Edition or July 14, 1975"
                  className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>

            {/* IAST Diacritics Insertion Toolbar */}
            <div className="rounded-2xl border border-[#e7d3b3] bg-[#fbf4e7] p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7c4b23]">
                  IAST Diacritics &amp; Punctuation Palette (inserts into{" "}
                  {activeTextField === "verse_text" ? "Verse" : "Verbatim Text"})
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {IAST_CHARS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => insertDiacritic(ch)}
                    className="h-7 min-w-7 rounded-md border border-[#e0c39a] bg-white px-1.5 font-serif text-sm text-[#2d251d] hover:bg-[#9e4711] hover:text-white hover:border-[#9e4711] transition-colors"
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                Sanskrit Verse / Root Text (Optional, for Purports)
              </label>
              <textarea
                ref={verseRef}
                rows={2}
                value={form.verse_text}
                onFocus={() => setActiveTextField("verse_text")}
                onChange={(e) =>
                  setForm((p) => ({ ...p, verse_text: e.target.value }))
                }
                placeholder="Optional verse transliteration or root śloka..."
                className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3.5 py-2.5 font-serif italic text-sm text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                Exact Verbatim Quote or Purport *
              </label>
              <textarea
                ref={verbatimRef}
                required
                rows={8}
                value={form.verbatim_text}
                onFocus={() => setActiveTextField("verbatim_text")}
                onChange={(e) =>
                  setForm((p) => ({ ...p, verbatim_text: e.target.value }))
                }
                placeholder="Paste or type the exact verbatim text character-for-character..."
                className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3.5 py-3 font-serif text-[16px] leading-relaxed text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                  Sanskrit Terms (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.sanskrit_terms}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, sanskrit_terms: e.target.value }))
                  }
                  placeholder="brahmacarya, tapasya, bhakti"
                  className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                  Topics (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.topics}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, topics: e.target.value }))
                  }
                  placeholder="Celibacy, Sense Control, Student Life"
                  className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                Curator Provenance Notes (Optional)
              </label>
              <input
                type="text"
                value={form.curator_notes}
                onChange={(e) =>
                  setForm((p) => ({ ...p, curator_notes: e.target.value }))
                }
                placeholder="Edition details, folio/tape verification note..."
                className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:bg-white focus:outline-hidden"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#9e4711] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7d360b] disabled:opacity-60 transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Verbatim Entry"
                  : "Publish Verbatim Entry"}
              </span>
            </button>
          </form>

          {/* Live Verbatim Preview */}
          <aside className="rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] p-6 shadow-xs lg:sticky lg:top-24">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#837463] mb-3">
              Live Archival Preview
            </p>
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#efe7d8]">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  ENTRY_TYPE_STYLES[form.entry_type].badgeClass
                }`}
              >
                {ENTRY_TYPE_STYLES[form.entry_type].label}
              </span>
              <span className="text-xs font-mono text-[#6a5d4f]">
                {form.date_display || form.year || "Year"}
              </span>
              {form.location && (
                <span className="text-xs text-[#756656]">· {form.location}</span>
              )}
            </div>

            {form.verse_text && (
              <div className="mt-4 rounded-xl bg-[#f8f2e6] p-3 font-serif italic text-sm text-[#4f4235] whitespace-pre-wrap">
                {form.verse_text}
              </div>
            )}

            <blockquote className="mt-4 font-serif text-[17px] leading-[1.75] text-[#1d1813] whitespace-pre-wrap">
              “
              {form.verbatim_text ||
                "Your exact verbatim quote or purport will appear here character-for-character..."}
              ”
            </blockquote>

            <div className="mt-4 pt-3 border-t border-[#f2eadc]">
              <p className="text-sm font-semibold text-[#2d251d]">
                {form.source_title || "Source Title"}
              </p>
              <p className="text-xs font-mono text-[#756656]">
                {form.source_reference || "Source Citation"}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: MANAGE ENTRIES */}
      {activeTab === "manage" && (
        <section className="rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1d1813]">
                Archive Ledger ({entriesMode === "supabase" ? "Supabase" : "Preview"})
              </h2>
              <p className="text-xs text-[#6a5d4f]">
                Edit or remove existing verbatim entries.
              </p>
            </div>
            <input
              type="search"
              value={manageSearch}
              onChange={(e) => setManageSearch(e.target.value)}
              placeholder="Filter entries..."
              className="rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:outline-hidden"
            />
          </div>

          <div className="divide-y divide-[#efe7d8]">
            {filteredManageEntries.map((entry) => (
              <div
                key={entry.id}
                className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full border px-2 py-0.5 font-semibold ${
                        ENTRY_TYPE_STYLES[entry.entry_type].badgeClass
                      }`}
                    >
                      {ENTRY_TYPE_STYLES[entry.entry_type].label}
                    </span>
                    <span className="font-mono text-[#6a5d4f]">
                      {entry.date_display}
                    </span>
                    <span className="font-semibold text-[#2d251d]">
                      {entry.source_title} ({entry.source_reference})
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-sm text-[#3d3227] line-clamp-2">
                    “{entry.verbatim_text}”
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditing(entry)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#d6c5a9] bg-[#faf6ee] px-2.5 py-1.5 text-xs font-medium text-[#4c4034] hover:border-[#9e4711] hover:text-[#9e4711]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEntry(entry.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: SYNONYM LEXICON */}
      {activeTab === "synonyms" && (
        <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-6 items-start">
          <form
            onSubmit={handleAddSynonymGroup}
            className="rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] p-6 space-y-4 shadow-xs"
          >
            <h2 className="font-serif text-xl font-semibold text-[#1d1813]">
              Add / Update Synonym Cluster
            </h2>
            <p className="text-xs text-[#6a5d4f]">
              Link Sanskrit terms with English equivalents so searching one term
              discovers all related verbatim quotes and purports.
            </p>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                Canonical Term *
              </label>
              <input
                type="text"
                required
                value={newCanonical}
                onChange={(e) => setNewCanonical(e.target.value)}
                placeholder="e.g., vairagya"
                className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                Synonyms &amp; Phrases (comma-separated) *
              </label>
              <textarea
                rows={3}
                required
                value={newSynonyms}
                onChange={(e) => setNewSynonyms(e.target.value)}
                placeholder="vairagya, detachment, renunciation, nonattachment, yukta-vairagya"
                className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6a5d4f] mb-1">
                Brief Gloss
              </label>
              <input
                type="text"
                value={newSynDesc}
                onChange={(e) => setNewSynDesc(e.target.value)}
                placeholder="Detachment from material sense gratification"
                className="w-full rounded-xl border border-[#d6c5a9] bg-[#faf6ee]/70 px-3 py-2 text-sm text-[#1d1813] focus:border-[#9e4711] focus:outline-hidden"
              />
            </div>

            <button
              type="submit"
              disabled={synSaving}
              className="rounded-xl bg-[#9e4711] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7d360b] disabled:opacity-60"
            >
              {synSaving ? "Saving..." : "Save Synonym Group"}
            </button>
          </form>

          <section className="rounded-3xl border border-[#e4d9c5] bg-[#fffdf9] p-6 shadow-xs space-y-3">
            <h2 className="font-serif text-xl font-semibold text-[#1d1813]">
              Active Concept Clusters
            </h2>
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {synonyms.map((group) => (
                <div
                  key={group.canonical_term}
                  className="rounded-2xl border border-[#efe7d8] bg-[#faf6ee]/60 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-[#8c3f12]">
                      {group.canonical_term}
                    </span>
                    <span className="text-[11px] text-[#837463]">
                      {group.synonyms.length} terms
                    </span>
                  </div>
                  {group.description && (
                    <p className="mt-1 text-xs text-[#5c5145]">
                      {group.description}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {group.synonyms.map((s) => (
                      <span
                        key={s}
                        className="rounded bg-white border border-[#e4d9c5] px-2 py-0.5 text-[11px] text-[#3d3227]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
