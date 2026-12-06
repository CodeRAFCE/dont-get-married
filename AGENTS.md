# Make My Marriage engineering guide

- Use MongoDB Atlas Free (M0) and AWS Free Tier resources where available. Check quotas and expected usage before choosing infrastructure. Obtain approval before introducing paid services or provisioning cloud resources.

- Read the [Master PRD](docs/MASTER-PRD.md) and the release-specific PRD in `docs/` before implementing a feature. Start with [V0.1 Foundation](docs/PRD-V0.1-Foundation.md).
- Follow the [system architecture](docs/SYSTEM-ARCHITECTURE.md), [API contracts](docs/API-DESIGN.md), [database design](docs/DATABASE-DESIGN.md) and [design guidelines](docs/DESIGN.md). Raise open product decisions before implementing behavior that depends on them.
- Keep route entry points in `src/app`, feature code in `src/features` and shared UI in `src/components/ui`. Keep MongoDB and secrets on the server and enforce wedding and resource scope at protected server entry points and services.
- Follow the setup and validation commands in [README.md](README.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
