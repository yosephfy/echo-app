# 0004 Three branches, three environments

Status: Accepted

## Context

The backend once deployed straight from `main` to a single Railway environment, so every change reached the only running backend at once, and a schema change had no place to be tried first.

## Decision

- Three protected branches, `dev`, `staging` and `main`, never deleted or force-pushed and changed only by pull request.
- Each branch deploys to its own Railway environment with its own Postgres, private bucket, secrets and backend.
- Changes are promoted in order, `dev` to `staging` to `main`, each step only after the previous one deployed and passed its smoke checks.

The steps are in [deployment](../runbooks/deployment.md).

## Consequences

A change takes three merges to reach production, and each environment needs its own variables. In return, migrations and behavior are tried on two environments before production, and production can be rolled back to its previous deploy on its own.
