# Documentation

One folder per kind of information. Rules for maintaining them are in [RULES.md](./RULES.md).

## Reference: how it works now

Current behavior only, no history. Updated in the same commit as the code.

- [Business rules](./reference/business-rules.md)
- [Architecture](./reference/architecture.md)
- [Project commands](./reference/commands.md)

## Decisions: why

Short numbered records. Never rewritten, only superseded.

- [0001 Lean development stack](./decisions/0001-lean-development-stack.md)
- [0002 Prisma replaces TypeORM](./decisions/0002-prisma-replaces-typeorm.md)
- [0003 Text-first product decisions](./decisions/0003-text-first-product-decisions.md)
- [0004 Three branches, three environments](./decisions/0004-three-branches-three-environments.md)
- [0005 Shared rules in two files with a parity test](./decisions/0005-shared-rules-in-two-files.md)
- [0006 Local disk photo storage for development](./decisions/0006-local-disk-photo-storage.md)

## Runbooks: how to do it

Steps a person can follow.

- [Development deployment](./runbooks/deployment.md)
- [Device testing on the iOS simulator](./runbooks/device-testing.md)

## Plans: work in flight

Temporary. Deleted when shipped.

- [Lean app architecture overhaul](./plans/lean-app-overhaul.md) — In progress.
- [Text-first social experience](./plans/text-first-social-experience.md) — Draft.
- [Text-first code changes](./plans/text-first-code-changes.md) — Shipped.

## In-app documents

- The text of the in-app Help and About screens is in [mobile/src/features/settings/content.ts](../mobile/src/features/settings/content.ts). The Terms and Privacy Policy are served by the backend from [backend/src/legal/content](../backend/src/legal/content/terms.md).
