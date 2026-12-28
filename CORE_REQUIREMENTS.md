# Paperclip compatibility

Checked against [Paperclip 820014bd](https://github.com/paperclipai/paperclip/tree/820014bd8bc8b8514ea26389eb8a4d8eb0bd7a75) and the published 2026.1221.0 plugin SDK.

## Where the controls appear

The host accepts goal entities in slot declarations, but `ui/src/pages/GoalDetail.tsx` does not mount plugin tabs. The upstream manifest and UI also lack dynamic tab badges. Use **Browse goal issues** from any task to pick a goal and see its count. Hosts with the additional goal outlet can still mount the Related Issues tab. The default task chat layout hides the issue tab strip. The **Show goals** control uses the taskDetailView outlet in `ui/src/pages/IssueDetail.tsx` and loads goal data on demand.

## Relationships and scale

An issue has one native goal. Additional relationships live in the plugin namespace. Removing a plugin link leaves any native relationship intact.

`PluginIssuesClient.list` in `packages/plugins/sdk/src/types.ts` lacks a goal filter. The worker pages through visible issues in batches of 200 and retains only list fields. Each goal change still reads the entire visible company list. Keep the host's visibility checks in this path. A direct read from the issues table would skip those checks.

For large companies, request a typed goal filter, a bulk read for linked IDs and paginated search for the picker. These need to preserve visibility through worker RPC and the host service. A goal filter alone would omit plugin-only relationships.
