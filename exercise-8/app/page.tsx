"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Command,
  FileCheck2,
  LoaderCircle,
  Plus,
  RotateCw,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";

type RequestStatus = "pending_approval" | "completed" | "rejected" | "timeout";

interface WorkflowRequest {
  requestId: string;
  action: string;
  status: RequestStatus;
  createdAt: string;
  reason?: string;
}

const STORAGE_KEY = "flowstate-workflow-requests";

const statusLabels: Record<RequestStatus, string> = {
  pending_approval: "Awaiting review",
  completed: "Approved",
  rejected: "Rejected",
  timeout: "Expired",
};

function formatTime(date: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

function isWorkflowRequest(value: unknown): value is WorkflowRequest {
  if (typeof value !== "object" || value === null) return false;
  if (
    !("requestId" in value) ||
    typeof value.requestId !== "string" ||
    !("action" in value) ||
    typeof value.action !== "string" ||
    !("status" in value) ||
    !("createdAt" in value) ||
    typeof value.createdAt !== "string"
  ) {
    return false;
  }

  const validStatus =
    value.status === "pending_approval" ||
    value.status === "completed" ||
    value.status === "rejected" ||
    value.status === "timeout";

  return (
    validStatus &&
    (!("reason" in value) || typeof value.reason === "string")
  );
}

export default function Home() {
  const [requests, setRequests] = useState<WorkflowRequest[]>([]);
  const [action, setAction] = useState("");
  const [search, setSearch] = useState("");
  const [today, setToday] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setToday(
      new Intl.DateTimeFormat("en", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date()).toUpperCase(),
    );
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setRequests(parsed.filter(isWorkflowRequest));
        }
      }
    } catch (storageError) {
      console.error("Could not load saved workflow requests", storageError);
      setError("Saved requests could not be loaded from this browser.");
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
    } catch (storageError) {
      console.error("Could not save workflow requests", storageError);
      setError("Your browser could not save this request list.");
    }
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const term = search.trim().toLowerCase();
    return requests.filter(
      (request) =>
        !term ||
        request.action.toLowerCase().includes(term) ||
        request.requestId.toLowerCase().includes(term),
    );
  }, [requests, search]);

  const pendingCount = requests.filter(
    (request) => request.status === "pending_approval",
  ).length;
  const approvedCount = requests.filter(
    (request) => request.status === "completed",
  ).length;
  const rejectedCount = requests.filter(
    (request) => request.status === "rejected",
  ).length;

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action.trim()) return;

    setError("");
    setNotice("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: action.trim() }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Could not submit this request.");
      }

      setRequests((current) => [data as WorkflowRequest, ...current]);
      setAction("");
      setNotice("Request sent. It will remain open for up to one hour.");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not submit this request.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function decide(request: WorkflowRequest, approved: boolean) {
    const reason = approved
      ? ""
      : window.prompt("Why are you rejecting this request?")?.trim() ?? "";

    if (!approved && !reason) return;

    setError("");
    setNotice("");
    setBusyRequestId(request.requestId);

    try {
      const response = await fetch(
        `/api/workflows/${encodeURIComponent(request.requestId)}/approval`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ approved, reason }),
        },
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Could not send your decision.");
      }

      setRequests((current) =>
        current.map((item) =>
          item.requestId === request.requestId
            ? {
                ...item,
                status: approved ? "completed" : "rejected",
                reason: approved ? undefined : reason,
              }
            : item,
        ),
      );
      setNotice(approved ? "Request approved." : "Request rejected.");
    } catch (decisionError) {
      setError(
        decisionError instanceof Error
          ? decisionError.message
          : "Could not send your decision.",
      );
    } finally {
      setBusyRequestId(null);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Flowstate home">
          <span className="brand-mark">
            <Command size={19} strokeWidth={2.5} />
          </span>
          <span>flowstate</span>
        </a>

        <div className="workspace-picker">
          <span className="workspace-avatar">S</span>
          <span className="workspace-copy">
            <strong>Studio workspace</strong>
            <small>Free plan</small>
          </span>
          <ChevronDown size={15} />
        </div>

        <p className="nav-label">WORKSPACE</p>
        <nav className="main-nav" aria-label="Main navigation">
          <a className="nav-item active" href="#overview">
            <span className="nav-icon"><Command size={17} /></span>
            Overview
          </a>
          <a className="nav-item" href="#requests">
            <span className="nav-icon"><FileCheck2 size={17} /></span>
            Requests
            {pendingCount > 0 && <span className="nav-count">{pendingCount}</span>}
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><Sparkles size={16} /></span>
            <strong>Keep work moving</strong>
            <p>Every request is tracked, reviewed, and ready for action.</p>
          </div>
          <div className="profile">
            <div className="profile-avatar">JD</div>
            <span className="profile-copy">
              <strong>Jordan Davis</strong>
              <small>Workspace admin</small>
            </span>
            <ChevronDown size={15} />
          </div>
        </div>
      </aside>

      <section className="main-panel" id="overview">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="crumb-slash">/</span>
            <strong>Overview</strong>
          </div>
          <div className="topbar-right">
            <span className="live-indicator"><i /> Workflow active</span>
            <span className="topbar-divider" />
            <div className="profile-avatar top-avatar">JD</div>
          </div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">{today || "YOUR WORKSPACE"}</p>
              <h1>Good morning, Jordan <span className="wave">✳</span></h1>
              <p className="heading-subtitle">
                Here&apos;s what&apos;s happening with your approval workflows.
              </p>
            </div>
            <button
              className="button button-primary heading-button"
              onClick={() => document.getElementById("action-input")?.focus()}
            >
              <Plus size={17} />
              New request
            </button>
          </div>

          <div className="stats-grid">
            <article className="stat-card">
              <div className="stat-top">
                <span className="stat-label">Awaiting review</span>
                <span className="stat-icon amber"><Clock3 size={17} /></span>
              </div>
              <div className="stat-value">{pendingCount}</div>
              <div className="stat-foot"><span className="stat-note">Needs your attention</span></div>
            </article>
            <article className="stat-card">
              <div className="stat-top">
                <span className="stat-label">Approved</span>
                <span className="stat-icon green"><CheckCircle2 size={17} /></span>
              </div>
              <div className="stat-value">{approvedCount}</div>
              <div className="stat-foot">
                <span className="stat-trend"><ArrowUpRight size={13} /> {approvedCount} this session</span>
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-top">
                <span className="stat-label">Rejected</span>
                <span className="stat-icon rose"><XCircle size={17} /></span>
              </div>
              <div className="stat-value">{rejectedCount}</div>
              <div className="stat-foot"><span className="stat-note">Decisions recorded</span></div>
            </article>
            <article className="stat-card stat-card-accent">
              <div className="stat-top">
                <span className="stat-label">Average response</span>
                <span className="stat-icon violet"><RotateCw size={17} /></span>
              </div>
              <div className="stat-value">—</div>
              <div className="stat-foot"><span className="stat-note">Based on completed requests</span></div>
            </article>
          </div>

          <div className="dashboard-grid">
            <section className="requests-panel panel" id="requests">
              <div className="panel-heading">
                <div>
                  <div className="panel-title-row">
                    <h2>Approval requests</h2>
                    <span className="total-pill">{requests.length}</span>
                  </div>
                  <p>Review and manage incoming actions</p>
                </div>
                <label className="search-box">
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <circle cx="8.8" cy="8.8" r="5.8" stroke="currentColor" strokeWidth="1.5" />
                    <path d="m13.2 13.2 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  <input
                    aria-label="Search requests"
                    placeholder="Search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </label>
              </div>

              {error && <div className="feedback error-feedback" role="alert">{error}</div>}
              {notice && <div className="feedback success-feedback" role="status">{notice}</div>}

              <div className="request-list">
                {filteredRequests.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon"><FileCheck2 size={21} /></span>
                    <strong>{search ? "No matching requests" : "Nothing in the queue yet"}</strong>
                    <p>{search ? "Try a different search term." : "Submit an action to start your first approval workflow."}</p>
                    {!search && (
                      <button
                        className="button button-light"
                        onClick={() => document.getElementById("action-input")?.focus()}
                      >
                        <Plus size={15} /> Create a request
                      </button>
                    )}
                  </div>
                ) : (
                  filteredRequests.map((request) => (
                    <article className="request-row" key={request.requestId}>
                      <div className={`request-symbol ${request.status}`}>
                        {request.status === "pending_approval" ? (
                          <Clock3 size={17} />
                        ) : request.status === "completed" ? (
                          <Check size={18} />
                        ) : request.status === "rejected" ? (
                          <X size={18} />
                        ) : (
                          <Clock3 size={17} />
                        )}
                      </div>
                      <div className="request-main">
                        <div className="request-title-line">
                          <h3>{request.action}</h3>
                          <span className={`status-pill ${request.status}`}>
                            <i />{statusLabels[request.status]}
                          </span>
                        </div>
                        <div className="request-meta">
                          <span>REQ-{request.requestId.slice(0, 8).toUpperCase()}</span>
                          <i />
                          <span>{formatTime(request.createdAt)}</span>
                          {request.reason && <><i /><span>Reason: {request.reason}</span></>}
                        </div>
                        {request.status === "pending_approval" && (
                          <div className="request-actions">
                            <button
                              className="button button-approve"
                              disabled={busyRequestId === request.requestId}
                              onClick={() => decide(request, true)}
                            >
                              {busyRequestId === request.requestId ? <LoaderCircle className="spin" size={14} /> : <Check size={14} />}
                              Approve
                            </button>
                            <button
                              className="button button-reject"
                              disabled={busyRequestId === request.requestId}
                              onClick={() => decide(request, false)}
                            >
                              <X size={14} /> Reject
                            </button>
                          </div>
                        )}
                      </div>
                      <span className="row-open" title={request.requestId}>
                        <ArrowDownLeft size={15} />
                      </span>
                    </article>
                  ))
                )}
              </div>
              <footer className="list-footer">
                <span>Showing {filteredRequests.length} of {requests.length} requests</span>
                <span className="secure-label"><ShieldCheck size={13} /> Secure workflow</span>
              </footer>
            </section>

            <aside className="right-column">
              <section className="new-request-card panel">
                <div className="new-card-heading">
                  <span className="new-card-icon"><Plus size={17} /></span>
                  <div>
                    <h2>Start a workflow</h2>
                    <p>Submit an action for approval</p>
                  </div>
                </div>
                <form onSubmit={submitRequest}>
                  <label className="field-label" htmlFor="action-input">What needs approval?</label>
                  <textarea
                    id="action-input"
                    value={action}
                    onChange={(event) => setAction(event.target.value)}
                    maxLength={500}
                    placeholder="e.g. Deploy the new billing service to production"
                    rows={4}
                  />
                  <div className="textarea-footer">
                    <span>Be specific about the action</span>
                    <span>{action.length}/500</span>
                  </div>
                  <div className="workflow-note">
                    <Clock3 size={14} />
                    <span>Approval window: <strong>1 hour</strong></span>
                  </div>
                  <button
                    type="submit"
                    className="button button-primary submit-button"
                    disabled={isSubmitting || !action.trim()}
                  >
                    {isSubmitting ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />}
                    {isSubmitting ? "Submitting…" : "Submit for approval"}
                  </button>
                </form>
              </section>

              <section className="activity-card panel">
                <div className="activity-heading">
                  <div>
                    <h2>Workflow steps</h2>
                    <p>What happens after you submit</p>
                  </div>
                  <span className="activity-badge"><ShieldCheck size={15} /></span>
                </div>
                <div className="timeline">
                  <div className="timeline-item">
                    <span className="timeline-icon done"><Check size={13} /></span>
                    <div><strong>Request received</strong><small>Action is recorded securely</small></div>
                  </div>
                  <div className="timeline-line" />
                  <div className="timeline-item">
                    <span className="timeline-icon waiting"><Clock3 size={13} /></span>
                    <div><strong>Waiting for approval</strong><small>Reviewer has up to 1 hour</small></div>
                  </div>
                  <div className="timeline-line" />
                  <div className="timeline-item">
                    <span className="timeline-icon idle"><ArrowUpRight size={13} /></span>
                    <div><strong>Action completed</strong><small>Runs only if approved</small></div>
                  </div>
                </div>
              </section>
            </aside>
          </div>

          <footer className="page-footer">
            <span>Flowstate <span className="footer-dot">·</span> Approval workflows</span>
            <span><span className="footer-dot">●</span> All systems operational</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
