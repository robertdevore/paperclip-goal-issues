# Goal Issues for Paperclip

Use **Browse goal issues** on a task to browse a goal’s issues or select **Show goals** on an issue to manage additional links.

Follow [Local development](#local-development) to test this checkout.

- npm: [`@robertdevore/paperclip-goal-issues`](https://www.npmjs.com/package/@robertdevore/paperclip-goal-issues)
- Source and releases: [github.com/robertdevore/paperclip-goal-issues](https://github.com/robertdevore/paperclip-goal-issues)
- Repository version `v0.1.2`

## Requirements

- Paperclip with external plugin support.
- Node.js 24.11 or newer for the checked Paperclip host.
- Enable the Goals surface to open native goal detail pages.

### Current Paperclip compatibility

Upstream Paperclip at `820014bd` hides issue tabs in the default chat layout. This build uses a collapsible task detail panel. The goal detail page lacks a plugin outlet, so this build adds a company page with a goal selector. The goal tab and dynamic badge are optional extensions for hosts that implement them. See [host requirements and scaling limits](./CORE_REQUIREMENTS.md).

## How it works

- Select **Browse goal issues** on a task or **Goal Issues** on hosts with plugin sidebar links and choose a goal.
- Search by issue identifier or title, then select **Link**.
- Open an issue and select **Show goals**.
- Search by goal title, then select **Link**.
- The same relationship is visible from the Goal Issues page and the issue panel.
- Company-scoped navigation preserves URLs such as `/KUJ/goals/<goal-id>` and `/KUJ/issues/KUJ-83`.

The plugin distinguishes two relationship types:

- **Paperclip goal link** — the native `issues.goal_id` relationship. It is read by the plugin and cannot be removed from the plugin UI.
- **Plugin link** — an additional relationship stored in the plugin's isolated `goal_issues` database namespace. It can be removed with **Unlink**.

The plugin does not change Paperclip's core issue or goal schema.

## Upgrade or uninstall

```bash
paperclipai plugin upgrade robertdevore.paperclip-goal-issues
paperclipai plugin uninstall robertdevore.paperclip-goal-issues
```

Uninstalling without a purge keeps plugin data available for a later reinstall. Use the plugin manager's purge option only when deleting the stored relationships is intentional.

## Local development

Clone the public repository when developing or testing changes locally:

```bash
git clone https://github.com/robertdevore/paperclip-goal-issues.git
cd paperclip-goal-issues
pnpm install
pnpm typecheck
pnpm test
pnpm build
paperclipai plugin install "$PWD"
pnpm dev
```

Paperclip watches the local plugin's built `dist/` files while `pnpm dev` is running. The repository uses the published `@paperclipai/plugin-sdk`, so a fresh clone does not require a local Paperclip checkout or an ignored SDK snapshot.

## Release maintenance

The npm package and GitHub repository are public. Maintainers can publish a new release with:

```bash
npm login --auth-type=web
npm whoami
npm version patch   # or minor / major
pnpm typecheck
pnpm test
pnpm build
npm pack --dry-run
git push origin master --follow-tags
npm publish --access public
```

Verify the published package and installation:

```bash
npm view @robertdevore/paperclip-goal-issues version
paperclipai plugin install @robertdevore/paperclip-goal-issues
paperclipai plugin inspect robertdevore.paperclip-goal-issues
```

If `npm whoami` returns `E401`, authenticate before publishing. The registry may report a misleading `E404` when the account is not authenticated or does not own the `@robertdevore` scope.

The package tarball contains only the built plugin, migration, README, license, and package metadata. Source, tests, development SDK snapshots, and lockfiles are not included.

## License

MIT
