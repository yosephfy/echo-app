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

## Runbooks: how to do it

Steps a person can follow.

- [Development deployment](./runbooks/deployment.md)

## Plans: work in flight

Temporary. Deleted when shipped.

- [Lean app architecture overhaul](./plans/lean-app-overhaul.md) — In progress.
- [Text-first social experience](./plans/text-first-social-experience.md) — Draft.
- [Text-first code changes](./plans/text-first-code-changes.md) — Approved.
- [Project commands](./plans/project-commands.md) — In progress.

## In-app documents

- The text of the in-app Help and About screens is in [mobile/src/features/settings/content.ts](../mobile/src/features/settings/content.ts). The Terms and Privacy Policy are served by the backend from [backend/src/legal/content](../backend/src/legal/content/terms.md).
