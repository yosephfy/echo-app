# 0002 Prisma replaces TypeORM

Status: Accepted

## Context

The text-first overhaul changes almost every table, and the development database holds nothing worth keeping. The existing TypeORM code had no migrations, loosely typed queries and 20 entities that would mostly be rewritten anyway.

## Decision

Replace TypeORM with Prisma. The whole database is dropped and modeled again in `backend/prisma/schema.prisma`, created by one initial Prisma Migrate migration that also holds the full-text index SQL. Services use the generated client; raw SQL is used only for the cooldown row lock, the Popular ranking and full-text search. Tests run against a real PostgreSQL database.

## Consequences

Schema changes are migrations applied with `prisma migrate deploy` before a deploy. A `generate` step runs on install. "Secret" is renamed "post" in the schema and API to match the product. Old TypeORM entities, `pg` and `DB_SYNCHRONIZE` are gone.
