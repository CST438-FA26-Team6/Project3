# ADR-0002: Use a Development JWT Signing Key

**Status:** Superseded by ADR-0003  
**Date:** 2026-11-16  
**Deciders:** Team 6  
**Supersedes:** none  
**Related PR(s):** add reproducible backend onboarding setup 52 backend
https://github.com/CST438-FA26-Team6/Project3-backend/pull/52
---

## Context

The backend requires `APP_JWT_SECRET_BASE64` to issue and validate application
JWTs. Local development and CI both needed a valid signing key before the
Spring application context could start and authentication tests could run.

During the initial backend setup, the goal was to keep local onboarding and CI
simple. A development-only signing key was included in `.env.example` and the
backend CI workflow so developers and automated tests could start the
application without separately configuring a secret.

The key was intended only for development and automated testing and was not
intended to be the production signing key.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Commit a development-only signing key | Simple local setup; fresh clones can start immediately; CI needs no additional secret configuration | The signing key is permanently visible in the public repository and Git history |
| Require environment-specific signing keys | Keeps usable signing keys outside source control | Adds setup for local development and CI |

## Decision

We will use a committed development-only JWT signing key for local development
and automated CI testing.

Production will use a separate signing key provided through the deployment
environment.

## Consequences

- **Good:** Developers can copy `.env.example` and start the backend without
  generating another value.
- **Good:** CI can run authentication tests without additional repository
  secret configuration.
- **Bad:** The development signing key is publicly visible and remains in Git
  history.
- **Bad:** A known signing key can be accidentally reused outside its intended
  development environment.
- **Follow-up:** Revisit this decision if the project's secret-scanning or
  environment-separation requirements make committed signing material
  inappropriate.