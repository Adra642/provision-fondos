---

name: api-module
description: Use when creating or extending a NestJS module or endpoint.
---

- Layout: module, controller, service, repository, specs.
- Controller: routing, guards, Zod validation pipe, Swagger decorators. No business logic.
- Service: business rules and transactions. Repository: the only place that calls Prisma.
- Every endpoint declares who may call it and filters data by that scope.
- Request and response schemas come from packages/shared.
- Add unit tests for rules and Supertest tests for permissions.
