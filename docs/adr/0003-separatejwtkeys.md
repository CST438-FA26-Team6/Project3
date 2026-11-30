# ADR-0003: Separate JWT Signing Keys by Environment

**Status:** Accepted  
**Date:** 2026-11-29  
**Deciders:** Team 6  
**Supersedes:** ADR-0002  
**Related PR(s):** dependabot and backend sec fix- 63
https://github.com/CST438-FA26-Team6/Project3-backend/pull/63

---

## Context

ADR-0002 chose a committed development-only JWT signing key because it made
local development and CI easier to configure.

That approach became inappropriate as the project added secret scanning and
separate deployment environments. Gitleaks detected the historical
development JWT signing value in `.env.example`, the backend CI workflow, and
test configuration.

The project now runs authentication code in several environments with
different security requirements:

- local development
- normal GitHub Actions CI
- Dependabot-triggered CI
- Render production

Dependabot-triggered workflows also require their own Dependabot secret
configuration rather than relying on the normal Actions repository secret.

Keeping a usable signing key in the public repository was no longer necessary
and created a risk that the known development key could be reused in another
environment.

## Options considered

| Option | Pros | Cons |
|---|---|---|
| Keep the committed development signing key | Simplest onboarding; no local key generation required | Signing material remains public and could be reused accidentally |
| Use one private signing key for every environment | Removes the key from source control and keeps configuration simple | A leak in one environment affects every environment |
| Use separate signing configuration for local, CI, and production | Limits key reuse and keeps production signing material separate | Requires additional environment and secret configuration |

## Decision

We will no longer store an active JWT signing key in `.env.example` or directly
in the CI workflow.

JWT signing configuration will be separated by environment:

- Local development generates a development-only key stored in the uncommitted
  `.env` file.
- GitHub Actions uses `APP_JWT_SECRET_BASE64` from an Actions repository secret.
- Dependabot-triggered CI uses the CI-only value through a Dependabot repository
  secret.
- Render production uses a separate production
  `APP_JWT_SECRET_BASE64` environment variable.

The production signing key must not be reused for local development or CI.

## Consequences

- **Good:** Active JWT signing keys are no longer committed to the repository.
- **Good:** Production signing material remains separate from development and
  CI.
- **Good:** Gitleaks can detect newly committed signing material without the
  current configuration intentionally containing a JWT key.
- **Good:** Compromise of a local or CI signing key does not require using the
  same key in production.
- **Bad:** Fresh local clones require an additional key-generation step before
  the backend can start.
- **Bad:** The CI-only signing value must be configured in both Actions and
  Dependabot secrets so both types of pull requests can run the backend test
  suite.
- **Follow-up:** Keep the README and runbook current with the local key
  generation and secret-rotation procedures.