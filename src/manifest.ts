import type { PaperclipPluginManifestV1 } from "@paperclipai/plugin-sdk";

// `badgeExportName` is supported by Paperclip hosts that implement dynamic
// detail-tab badges. Keep the declaration in the emitted manifest while
// allowing this package to typecheck against the currently published SDK,
// whose type definition predates that optional field.
const goalIssuesSlot = {
  type: "detailTab" as const,
  id: "goal-issues-detail-tab",
  displayName: "Related Issues",
  exportName: "GoalIssuesDetailTab",
  badgeExportName: "GoalIssuesTabBadge",
  entityTypes: ["goal" as const],
  order: 40,
};

const issueGoalsSlot = {
  type: "taskDetailView" as const,
  id: "issue-goals-panel",
  displayName: "Goals",
  exportName: "IssueGoalsPanel",
  entityTypes: ["issue" as const],
  order: 40,
};

const manifest: PaperclipPluginManifestV1 = {
  id: "robertdevore.paperclip-goal-issues",
  apiVersion: 1,
  version: "0.1.2",
  displayName: "Goal Issues",
  description: "Track issues related to Paperclip goals without changing Paperclip core.",
  author: "Robert DeVore",
  categories: ["ui"],
  capabilities: [
    "database.namespace.migrate",
    "database.namespace.read",
    "database.namespace.write",
    "goals.read",
    "issues.read",
    "ui.page.register",
    "ui.sidebar.register",
    "ui.detailTab.register"
  ],
  entrypoints: {
    worker: "./dist/worker.js",
    ui: "./dist/ui"
  },
  database: {
    namespaceSlug: "goal_issues",
    migrationsDir: "migrations",
    coreReadTables: ["goals", "issues"]
  },
  ui: {
    slots: [
      goalIssuesSlot,
      issueGoalsSlot,
      { type: "sidebar", id: "goal-issues-sidebar", displayName: "Goal Issues", exportName: "GoalIssuesSidebar" },
      { type: "page", id: "goal-issues-page", displayName: "Goal Issues", exportName: "GoalIssuesPage", routePath: "goal-issues" },
    ]
  }
};

export default manifest;
