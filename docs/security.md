# Security Threat Model

This document identifies five required security threats and the controls used
to mitigate them.

## 1. Cross-User Access

### Threat

An authenticated user could attempt to access or modify another user's account
or personal data.

### Mitigation

Personal account operations derive the current user from the authenticated JWT
subject instead of accepting a user ID from the client. Administrative
operations are separately protected by the `ADMIN` role.

Implementation and tests:

- [`UserController.kt`](../src/main/kotlin/com/cst438/team6/project3/user/UserController.kt)
- [`UserControllerTest.kt`](../src/test/kotlin/com/cst438/team6/project3/user/UserControllerTest.kt)
- [`UserApiIntegrationTest.kt`](../src/test/kotlin/com/cst438/team6/project3/user/UserApiIntegrationTest.kt)
- [`AdminUserControllerTest.kt`](../src/test/kotlin/com/cst438/team6/project3/user/AdminUserControllerTest.kt)

## 2. Token Theft or Replay

### Threat

An attacker who obtains a valid application JWT could replay it to make
authenticated requests until the token expires.

### Mitigation

The backend issues signed application JWTs with an expiration time and validates
them using Spring Security's OAuth2 Resource Server support. The default JWT
lifetime is one hour (`PT1H`). Native token storage uses Expo SecureStore, and
logout removes the stored application token.

Implementation and tests:

- [`AppTokenService.kt`](../src/main/kotlin/com/cst438/team6/project3/service/AppTokenService.kt)
- [`JwtConfig.kt`](../src/main/kotlin/com/cst438/team6/project3/config/JwtConfig.kt)
- [`SecurityConfig.kt`](../src/main/kotlin/com/cst438/team6/project3/config/SecurityConfig.kt)
- [`AppTokenServiceTest.kt`](../src/test/kotlin/com/cst438/team6/project3/service/AppTokenServiceTest.kt)
- Frontend: `src/auth/tokenStore.ts`

### Residual Risk

The application does not implement server-side revocation of already-issued
stateless JWTs. A stolen valid token can remain usable until it expires.
Role changes also take effect in newly issued tokens rather than modifying
tokens that have already been issued.

## 3. Secret Leakage

### Threat

JWT signing keys, OAuth client secrets, database credentials, or other
sensitive configuration could accidentally be committed or exposed.

### Mitigation

Production secrets are supplied through environment variables. Local, CI, and
production JWT signing keys are separated. OAuth client secrets remain on the
backend and are not stored in `EXPO_PUBLIC_*` variables.

Gitleaks scans pull requests in both repositories. GitHub secret scanning and
push protection are also enabled on both repositories.

Configuration and workflows:

- Backend [`application.yml`](../src/main/resources/application.yml)
- Backend [`.gitleaks.toml`](../.gitleaks.toml)
- Backend [`backend-ci.yml`](../.github/workflows/backend-ci.yml)
- Frontend [`frontend-ci.yml`](https://github.com/CST438-FA26-Team6/Project3/blob/main/.github/workflows/frontend-ci.yml)

## 4. Vulnerable Dependencies

### Threat

A vulnerable third-party dependency could introduce a known security weakness
into the frontend or backend.

### Mitigation

Dependabot monitors Gradle dependencies in the backend and npm dependencies in
the frontend. Dependency-update pull requests are reviewed and run through the
normal CI checks before merging.

Configuration:

- Backend [`dependabot.yml`](../.github/dependabot.yml)
- Frontend [`dependabot.yml`](https://github.com/CST438-FA26-Team6/Project3/blob/main/.github/dependabot.yml)

## 5. Destructive Admin Action

### Threat

A regular authenticated user could attempt to directly call administrative
endpoints that modify shared titles or another user's privileges.

### Mitigation

Administrative endpoints enforce the `ADMIN` role on the server using
`@PreAuthorize("hasRole('ADMIN')")`. Authenticated users without that role
receive `403 Forbidden`.

Admin role changes are persisted to the database, and newly issued JWTs contain
the user's current role.

Implementation and tests:

- [`SecurityConfig.kt`](../src/main/kotlin/com/cst438/team6/project3/config/SecurityConfig.kt)
- [`AdminUserController.kt`](../src/main/kotlin/com/cst438/team6/project3/user/AdminUserController.kt)
- [`AdminUserControllerTest.kt`](../src/test/kotlin/com/cst438/team6/project3/user/AdminUserControllerTest.kt)
- [`AdminUserApiIntegrationTest.kt`](../src/test/kotlin/com/cst438/team6/project3/user/AdminUserApiIntegrationTest.kt)
- [`AdminTitleControllerIntegrationTest.kt`](../src/test/kotlin/com/cst438/team6/project3/title/AdminTitleControllerIntegrationTest.kt)