import {
  useHostLocation,
  useHostNavigation,
  usePluginAction,
  usePluginData,
  type PluginDetailTabProps,
  type PluginPageProps,
} from "@paperclipai/plugin-sdk/ui";
import { useMemo, useState, type ReactNode } from "react";
import type { Goal, Issue } from "@paperclipai/plugin-sdk";

type IssueRow = Pick<Issue, "id" | "identifier" | "title" | "status" | "goalId">;
type RelatedIssue = IssueRow & { relationship: "core" | "plugin" | "both" };
type GoalIssuesData = { goal: Goal; related: RelatedIssue[]; available: IssueRow[] };
type RelatedGoal = Goal & { relationship: "core" | "plugin" | "both" };
type IssueGoalsData = { issue: Issue; related: RelatedGoal[]; available: Goal[] };

const panelStyle = {
  display: "grid",
  gap: "0.75rem",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-md)",
  background: "var(--background)",
  overflow: "hidden",
} as const;

const buttonStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: "2rem",
  padding: "0.375rem 0.625rem",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-md)",
  background: "var(--background)",
  color: "var(--foreground)",
  fontSize: "var(--text-micro)",
  fontWeight: 500,
  cursor: "pointer",
} as const;

const inputStyle = {
  width: "100%",
  minHeight: "2.25rem",
  padding: "0.5rem 0.625rem",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-md)",
  background: "transparent",
  color: "var(--foreground)",
  fontSize: "var(--text-compact)",
  outline: "none",
  boxSizing: "border-box",
} as const;

function issueRef(issue: IssueRow): string {
  return issue.identifier ?? issue.id;
}

function useCompanyScopedPath(path: string): string {
  const { pathname } = useHostLocation();
  const companyPrefix = pathname.split("/").filter(Boolean)[0];
  return companyPrefix ? `/${companyPrefix}${path}` : path;
}

function IssueLink({ issue, children }: { issue: IssueRow; children: ReactNode }) {
  const navigation = useHostNavigation();
  const href = useCompanyScopedPath(`/issues/${encodeURIComponent(issueRef(issue))}`);
  return <a {...navigation.linkProps(href)} style={{ color: "inherit", textDecoration: "none" }}>{children}</a>;
}

function GoalLink({ goal, children }: { goal: Goal; children: ReactNode }) {
  const navigation = useHostNavigation();
  const href = useCompanyScopedPath(`/goals/${encodeURIComponent(goal.id)}`);
  return <a {...navigation.linkProps(href)} style={{ color: "inherit", textDecoration: "none" }}>{children}</a>;
}

export function GoalIssuesSidebar() {
  const href = useCompanyScopedPath("/goal-issues");
  const navigation = useHostNavigation();
  return <a {...navigation.linkProps(href)} className="block px-4 py-2 text-sm">Goal Issues</a>;
}

export function GoalIssuesPage({ context }: PluginPageProps) {
  if (!context.companyId) return <p>Select a company to view goal issues.</p>;
  return <GoalPicker key={context.companyId} companyId={context.companyId} />;
}

function GoalPicker({ companyId }: { companyId: string }) {
  const [selected, setSelected] = useState("");
  const { data, error } = usePluginData<Pick<Goal, "id" | "title">[]>("goal-options", { companyId });
  if (error) return <p role="alert">{error.message}</p>;
  if (!data) return <p>Loading goals…</p>;
  if (!data.length) return <p>No goals found.</p>;
  const goalId = data.find(goal => goal.id === selected)?.id ?? data[0].id;
  return (
    <main className="mx-auto max-w-7xl space-y-4 p-6">
      <label>Goal
        <select style={inputStyle} value={goalId} onChange={event => setSelected(event.currentTarget.value)}>
          {data.map(goal => <option key={goal.id} value={goal.id}>{goal.title}</option>)}
        </select>
      </label>
      <GoalIssuesSurface key={goalId} context={{ companyId, entityId: goalId }} />
    </main>
  );
}

function GoalIssuesSurface({ context }: { context: { companyId: string | null; entityId: string } }) {
  const goalId = context.entityId;
  const [search, setSearch] = useState("");
  const { data, loading, error, refresh } = usePluginData<GoalIssuesData>("goal-issues", {
    companyId: context.companyId,
    goalId,
  });
  const linkIssue = usePluginAction("link-issue");
  const unlinkIssue = usePluginAction("unlink-issue");
  const [pendingIssueId, setPendingIssueId] = useState<string | null>(null);

  const available = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return data?.available ?? [];
    return (data?.available ?? []).filter((issue) => `${issue.identifier ?? ""} ${issue.title}`.toLowerCase().includes(needle));
  }, [data?.available, search]);

  if (!context.companyId) return <p>Select a company to view goal issues.</p>;
  if (loading && !data) return <p>Loading goal issues…</p>;
  if (error) return <p role="alert">Unable to load goal issues: {error.message}</p>;
  if (!data) return null;

  async function mutate(action: typeof linkIssue, issueId: string) {
    setPendingIssueId(issueId);
    try {
      await action({ companyId: context.companyId, goalId, issueId });
      await refresh();
    } finally {
      setPendingIssueId(null);
    }
  }

  return (
    <section style={{ display: "grid", gap: "1rem" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, color: "var(--foreground)", fontSize: "var(--text-compact)", fontWeight: 600 }}>Related Issues</h1>
          <p style={{ margin: "0.25rem 0 0", color: "var(--muted-foreground)", fontSize: "var(--text-micro)" }}>Track the work that moves a goal forward.</p>
        </div>
        <button type="button" style={buttonStyle} onClick={() => void refresh()}>Refresh</button>
      </header>

      <div style={{ display: "grid", gap: "0.625rem" }}>
        <h2 style={{ margin: 0, color: "var(--foreground)", fontSize: "var(--text-compact)", fontWeight: 600 }}>Related issues ({data.related.length})</h2>
        {data.related.length === 0 ? <p style={{ color: "var(--muted-foreground)", fontSize: "var(--text-micro)" }}>No related issues yet.</p> : (
          <div style={panelStyle}>
            {data.related.map((issue) => (
              <article key={issue.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", padding: "0.625rem 0.75rem", borderBottom: "1px solid var(--border)" }}>
                <IssueLink issue={issue}>
                  <div style={{ color: "var(--foreground)", fontSize: "var(--text-compact)" }}><strong style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: "var(--text-micro)" }}>{issue.identifier ?? issue.id.slice(0, 8)}</strong> {issue.title}</div>
                  <small style={{ color: "var(--muted-foreground)", fontSize: "var(--text-micro)" }}>{issue.status} · {issue.relationship === "core" ? "Paperclip goal link" : issue.relationship === "both" ? "Paperclip + plugin link" : "Plugin link"}</small>
                </IssueLink>
                {issue.relationship === "plugin" || issue.relationship === "both" ? (
                  <button type="button" style={buttonStyle} disabled={pendingIssueId === issue.id} onClick={() => void mutate(unlinkIssue, issue.id)}>Unlink</button>
                ) : <small style={{ color: "var(--muted-foreground)", fontSize: "var(--text-micro)" }}>Core link</small>}
              </article>
            ))}
          </div>
        )}
      </div>

      <div style={{ display: "grid", gap: "0.625rem" }}>
        <h2 style={{ margin: 0, color: "var(--foreground)", fontSize: "var(--text-compact)", fontWeight: 600 }}>Add an issue</h2>
        <input style={inputStyle} value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Search available issues" aria-label="Search available issues" />
        {available.length > 0 ? (
          <div style={panelStyle}>
            {available.slice(0, 50).map((issue) => (
              <article key={issue.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", padding: "0.625rem 0.75rem", borderBottom: "1px solid var(--border)" }}>
                <IssueLink issue={issue}><span style={{ color: "var(--foreground)", fontSize: "var(--text-compact)" }}><strong style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: "var(--text-micro)" }}>{issue.identifier ?? issue.id.slice(0, 8)}</strong> {issue.title}</span></IssueLink>
                <button type="button" style={buttonStyle} disabled={pendingIssueId === issue.id} onClick={() => void mutate(linkIssue, issue.id)}>Link</button>
              </article>
            ))}
          </div>
        ) : <p style={{ color: "var(--muted-foreground)", fontSize: "var(--text-micro)" }}>No matching unlinked issues.</p>}
      </div>
    </section>
  );
}

export function GoalIssuesDetailTab({ context }: PluginDetailTabProps) {
  return <GoalIssuesSurface context={context} />;
}

export function GoalIssuesTabBadge({ context }: PluginDetailTabProps) {
  const { data, loading } = usePluginData<GoalIssuesData>("goal-issues", {
    companyId: context.companyId,
    goalId: context.entityId,
  });

  if (loading && !data) return <span aria-label="Loading related issue count">(…)</span>;
  return <span aria-label={`${data?.related.length ?? 0} related issues`}>({data?.related.length ?? 0})</span>;
}

function IssueGoalsSurface({ context }: { context: { companyId: string | null; entityId?: string | null } }) {
  const [search, setSearch] = useState("");
  const { data, loading, error, refresh } = usePluginData<IssueGoalsData>("issue-goals", {
    companyId: context.companyId,
    issueId: context.entityId,
  });
  const linkGoal = usePluginAction("link-goal");
  const unlinkGoal = usePluginAction("unlink-goal");
  const [pendingGoalId, setPendingGoalId] = useState<string | null>(null);

  const available = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return data?.available ?? [];
    return (data?.available ?? []).filter((goal) => `${goal.title} ${goal.level}`.toLowerCase().includes(needle));
  }, [data?.available, search]);

  if (!context.companyId) return <p>Select a company to view issue goals.</p>;
  if (loading && !data) return <p>Loading issue goals…</p>;
  if (error) return <p role="alert">Unable to load issue goals: {error.message}</p>;
  if (!data) return null;

  async function mutate(action: typeof linkGoal, goalId: string) {
    setPendingGoalId(goalId);
    try {
      await action({ companyId: context.companyId, issueId: context.entityId, goalId });
      await refresh();
    } finally {
      setPendingGoalId(null);
    }
  }

  return (
    <section style={{ display: "grid", gap: "1rem" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, color: "var(--foreground)", fontSize: "var(--text-compact)", fontWeight: 600 }}>Goals</h1>
          <p style={{ margin: "0.25rem 0 0", color: "var(--muted-foreground)", fontSize: "var(--text-micro)" }}>Connect this issue to the goals it supports.</p>
        </div>
        <button type="button" style={buttonStyle} onClick={() => void refresh()}>Refresh</button>
      </header>

      <div style={{ display: "grid", gap: "0.625rem" }}>
        <h2 style={{ margin: 0, color: "var(--foreground)", fontSize: "var(--text-compact)", fontWeight: 600 }}>Related goals ({data.related.length})</h2>
        {data.related.length === 0 ? <p style={{ color: "var(--muted-foreground)", fontSize: "var(--text-micro)" }}>No related goals yet.</p> : (
          <div style={panelStyle}>
            {data.related.map((goal) => (
              <article key={goal.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", padding: "0.625rem 0.75rem", borderBottom: "1px solid var(--border)" }}>
                <GoalLink goal={goal}>
                  <div style={{ color: "var(--foreground)", fontSize: "var(--text-compact)" }}>{goal.title}</div>
                  <small style={{ color: "var(--muted-foreground)", fontSize: "var(--text-micro)" }}>{goal.level} · {goal.status} · {goal.relationship === "core" ? "Paperclip goal link" : goal.relationship === "both" ? "Paperclip + plugin link" : "Plugin link"}</small>
                </GoalLink>
                {goal.relationship === "plugin" || goal.relationship === "both" ? (
                  <button type="button" style={buttonStyle} disabled={pendingGoalId === goal.id} onClick={() => void mutate(unlinkGoal, goal.id)}>Unlink</button>
                ) : <small style={{ color: "var(--muted-foreground)", fontSize: "var(--text-micro)" }}>Core link</small>}
              </article>
            ))}
          </div>
        )}
      </div>

      <div style={{ display: "grid", gap: "0.625rem" }}>
        <h2 style={{ margin: 0, color: "var(--foreground)", fontSize: "var(--text-compact)", fontWeight: 600 }}>Add to a goal</h2>
        <input style={inputStyle} value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Search goals" aria-label="Search goals" />
        {available.length > 0 ? (
          <div style={panelStyle}>
            {available.slice(0, 50).map((goal) => (
              <article key={goal.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", padding: "0.625rem 0.75rem", borderBottom: "1px solid var(--border)" }}>
                <GoalLink goal={goal}><span style={{ color: "var(--foreground)", fontSize: "var(--text-compact)" }}>{goal.title}</span></GoalLink>
                <button type="button" style={buttonStyle} disabled={pendingGoalId === goal.id} onClick={() => void mutate(linkGoal, goal.id)}>Link</button>
              </article>
            ))}
          </div>
        ) : <p style={{ color: "var(--muted-foreground)", fontSize: "var(--text-micro)" }}>No matching unlinked goals.</p>}
      </div>
    </section>
  );
}

export function IssueGoalsPanel({ context }: PluginDetailTabProps) {
  const href = useCompanyScopedPath("/goal-issues");
  const navigation = useHostNavigation();
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button type="button" style={buttonStyle} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Hide goals" : "Show goals"}
      </button>
      <a {...navigation.linkProps(href)} style={{ marginLeft: "1rem" }}>Browse goal issues</a>
      {open && <IssueGoalsSurface key={context.entityId} context={context} />}
    </section>
  );
}
