# Architecture

The mobile app calls one NestJS HTTP API and connects to its root Socket.IO namespace with a JWT. NestJS owns authorization and business rules. PostgreSQL stores accounts, content, reports, chat, settings, and streaks. A private Railway S3-compatible bucket stores uploaded avatar and chat images; the database stores object keys. The backend issues short upload grants. Public avatar reads redirect to short-lived signed URLs; authenticated chat reads stream through the backend after membership checks.

The local app uses Expo tooling and `expo-notifications` for device reminders. The server does not send remote push notifications or call a moderation provider. Railway runs the backend, PostgreSQL, and the private media bucket. The former Redis and Expo development services have been removed. A detached Redis volume remains pending a separate deletion decision; it is not connected to the app.

See [business rules](./business-rules.md) for product behavior and [deployment](../runbooks/deployment.md) for setup.
