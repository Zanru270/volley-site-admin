"use client";

import { useOptimistic, useState } from "react";
import { Archive, Check, ChevronDown, Clock, Mail, Phone, Reply, type LucideIcon } from "lucide-react";
import { Badge, CountPill, SearchBox } from "@/components/ui";
import { useAction } from "@/components/forms";
import { setMessageStatus } from "./actions";

export type ContactMessage = {
  id: string;
  created_at: string;
  name: string;
  surname: string;
  email: string;
  phone: string;
  message: string;
  status: "new" | "replied" | "closed";
  handled_at: string | null;
};

const TABS = ["new", "replied", "closed", "all"] as const;
type Tab = (typeof TABS)[number];
const LABELS: Record<Tab, string> = { new: "New", replied: "Replied", closed: "Closed", all: "Everyone" };
const TONE = { new: "yellow", replied: "lemon", closed: "stone" } as const;

const fullName = (m: ContactMessage) => `${m.name} ${m.surname}`.trim();
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Johannesburg",
  });

/* The Contact form's messages, as the waitlist's applications are laid
   out: a tab per status (with counts), a search, and a row each that opens
   in place with the message and its controls. A mark shows at once and
   goes back if it couldn't be saved. */
export default function MessagesList({ messages: saved }: { messages: ContactMessage[] }) {
  const [messages, show] = useOptimistic(saved, (all, { id, status }: { id: string; status: ContactMessage["status"] }) =>
    all.map((m) => (m.id === id ? { ...m, status } : m)),
  );
  const [tab, setTab] = useState<Tab>("new");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const { pending, run } = useAction();

  const inTab = (t: Tab) => (t === "all" ? messages : messages.filter((m) => m.status === t));
  const q = search.trim().toLowerCase();
  const shown = inTab(tab).filter(
    (m) => !q || [fullName(m), m.email, m.phone, m.message].some((t) => t?.toLowerCase().includes(q)),
  );
  const mark = (m: ContactMessage, status: ContactMessage["status"]) =>
    run(() => setMessageStatus(m.id, status), `Marked ${LABELS[status].toLowerCase()}`, undefined, () => show({ id: m.id, status }));

  return (
    <>
      <div className="mb-4 rounded-2xl border border-ink/10 bg-white p-4">
        <SearchBox value={search} onChange={setSearch} placeholder="Search names, emails, messages..." />
      </div>

      <div role="tablist" aria-label="Status" className="mb-5 flex items-center gap-6 overflow-x-auto border-b border-ink/10">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`-mb-px shrink-0 cursor-pointer border-b-2 pb-3 text-sm font-medium whitespace-nowrap transition-colors ${
              tab === t ? "border-ink text-ink" : "border-transparent text-ink/50 hover:text-ink"
            }`}
          >
            {LABELS[t]} <span className={tab === t ? "text-ink/45" : "text-ink/30"}>({inTab(t).length})</span>
          </button>
        ))}
        <span className="ml-auto shrink-0 pb-3">
          <CountPill>
            {shown.length} {shown.length === 1 ? "message" : "messages"}
          </CountPill>
        </span>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-ink/10 bg-white px-6 py-14 text-center text-sm text-ink/50">
          {messages.length === 0 ? "No messages yet." : q ? `Nothing matches "${search}".` : "Nothing here."}
        </p>
      ) : (
        <ul className="divide-y divide-ink/8 overflow-hidden rounded-2xl border border-ink/10 bg-white">
          {shown.map((m) => {
            const open = openId === m.id;
            const pill = (status: ContactMessage["status"], label: string, Icon: LucideIcon) => (
              <button
                type="button"
                disabled={pending || m.status === status}
                onClick={() => mark(m, status)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-default ${
                  m.status === status
                    ? "border-ink bg-white text-ink shadow-sm"
                    : "border-ink/12 bg-white text-ink/55 hover:border-ink/40 hover:text-ink disabled:opacity-50"
                }`}
              >
                <Icon className="size-3.5" /> {label}
              </button>
            );
            const subject = encodeURIComponent("Your message to Volley");
            return (
              <li key={m.id} className={open ? "bg-bone/30" : ""}>
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : m.id)}
                  aria-expanded={open}
                  className="flex w-full cursor-pointer items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-bone/40"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{fullName(m)}</span>
                    <span className="block truncate text-xs text-ink/55">{m.message || "(No message)"}</span>
                  </span>
                  <span className="hidden truncate text-xs text-ink/50 md:block md:w-56">{m.email}</span>
                  <span className="hidden w-36 shrink-0 text-right text-xs text-ink/50 tabular-nums sm:block">{when(m.created_at)}</span>
                  <span className="w-20 shrink-0 text-right">
                    <Badge tone={TONE[m.status]}>{LABELS[m.status]}</Badge>
                  </span>
                  <ChevronDown className={`size-4 shrink-0 text-ink/35 transition-transform ${open ? "rotate-180" : ""}`} />
                </button>

                {open && (
                  <div className="space-y-4 border-t border-ink/8 px-4 pt-4 pb-5 md:px-6">
                    <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-ink/75">
                      <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1.5 underline-offset-2 hover:underline">
                        <Mail className="size-3.5 text-ink/40" /> {m.email}
                      </a>
                      {m.phone && (
                        <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1.5 underline-offset-2 hover:underline">
                          <Phone className="size-3.5 text-ink/40" /> {m.phone}
                        </a>
                      )}
                      <span className="text-ink/50">Sent {when(m.created_at)}</span>
                    </div>
                    <p className="rounded-xl bg-white px-4 py-3 text-sm leading-relaxed whitespace-pre-line text-ink">
                      {m.message || "(No message)"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 border-t border-ink/10 pt-4">
                      <a
                        href={`mailto:${m.email}?subject=${subject}`}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-bone transition-colors hover:bg-green"
                      >
                        <Reply className="size-3.5" /> Reply by email
                      </a>
                      <span aria-hidden="true" className="mx-1 hidden h-5 border-l border-ink/12 sm:block" />
                      {pill("new", "Mark as new", Clock)}
                      {pill("replied", "Mark replied", Check)}
                      {pill("closed", "Close", Archive)}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
