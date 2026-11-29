# Frontend Onboarding Runbook

This runbook starts both repositories while keeping Docker limited to the
backend. Use separate terminals for the backend and frontend.

## 1. Check prerequisites

Install and start:

- Git
- Node.js 22 and npm
- Docker Desktop with Docker Compose
- Java 21 for backend tests

Check the tools:

```bash
git --version
node --version
npm --version
docker --version
docker compose version
java -version
```

## 2. Clone both repositories

```bash
mkdir Project3-workspace
cd Project3-workspace
git clone https://github.com/CST438-FA26-Team6/Project3.git
git clone https://github.com/CST438-FA26-Team6/Project3-backend.git
```

Confirm both default branches:

```bash
git -C Project3 branch --show-current
git -C Project3-backend branch --show-current
```

Both commands should report `main`.

## 3. Start the backend in Terminal 1

```bash
cd /path/to/Project3-workspace/Project3-backend
cp .env.example .env
docker compose up --build
```

Leave that terminal running. In another terminal, verify the API using the
Spring Boot Actuator health endpoint:

```bash
curl http://localhost:8080/actuator/health
```

Expected response:

```json
{"status":"UP"}
```

Follow the backend README if you want to load the sample titles.

## 4. Start the frontend in Terminal 2

```bash
cd /path/to/Project3-workspace/Project3
npm ci
cp .env.example .env
npx expo start --web
```

The browser should display the Anime and Manga Tracker login screen at
approximately `http://localhost:8081`.

The default frontend API URL is `http://localhost:8080`, so the backend must
remain running while testing API features.

## 5. OAuth expectations

The app can start and the automated tests can pass with blank OAuth client
IDs. Real Google or GitHub login requires test client IDs supplied by the team
and matching provider configuration. Provider client secrets must never be
added to the frontend or committed to either repository.

After changing `.env`, restart Expo:

```bash
npx expo start --web --clear
```

## 6. Run the frontend checks

Stop the Expo server with `Ctrl+C`, or use another terminal in `Project3`:

```bash
npm test -- --runInBand
npx expo export --platform web
```

The Jest test suite should complete successfully. The web export should finish
successfully and create the ignored `dist` directory.

## 7. Run the backend checks

Keep Docker Desktop running:

```bash
cd /path/to/Project3-workspace/Project3-backend
./gradlew clean check
```

The command should end with `BUILD SUCCESSFUL`.

Backend CI also runs the test and coverage check, Gitleaks secret scanning,
and the Docker image build.

## 8. Stop the project

Stop Expo and the foreground Compose process with `Ctrl+C`, then run:

```bash
cd /path/to/Project3-workspace/Project3-backend
docker compose down
```

## 9. Production health check

The deployed backend exposes the Spring Boot Actuator health endpoint:

```text
/actuator/health
```

Verify the deployed backend with:

```bash
curl https://<backend-host>/actuator/health
```

Expected response:

```json
{"status":"UP"}
```

After a deployment, also confirm that the frontend loads and can reach the
backend API.

## 10. Deploy production

Before deploying:

1. Confirm the intended pull requests are merged.
2. Confirm the required CI checks are green.
3. Confirm the intended release/tag is being deployed.
4. Confirm the required production environment variables are configured.
5. Deploy the intended release.
6. Wait for the deployment to finish.
7. Verify `/actuator/health`.
8. Verify the deployed frontend can reach the backend.

A successful build alone does not confirm that the deployed application is
healthy.

## 11. Roll back production

Use a rollback when a new deployment is broken and a previous successful
deployment is known to work.

For a Render service:

1. Open the affected service.
2. Open the Deploys page.
3. Find the previous successful deploy.
4. Select Rollback.
5. Confirm the rollback.
6. Wait for the rollback to finish.
7. Verify `/actuator/health`.
8. Verify the frontend can reach the backend.

After the service is stable, investigate the failed release before deploying
it again.

If a release includes database changes, confirm that the previous application
version is compatible with the current database before relying on a code
rollback.

## 12. Rotate a secret

Rotate a secret if it is exposed, committed, shared incorrectly, or otherwise
requires replacement.

Never commit the replacement value.

### JWT signing key

Local development, GitHub Actions CI, and Render production must use separate
JWT signing keys.

The backend variable is:

```text
APP_JWT_SECRET_BASE64
```

For CI, replace the `APP_JWT_SECRET_BASE64` GitHub Actions repository secret.

For production, replace the `APP_JWT_SECRET_BASE64` environment variable in
the backend Render service.

After rotating the production JWT signing key, previously issued application
JWTs will no longer validate. Users must sign in again to receive new tokens.

After updating production, redeploy or restart the backend and verify:

```text
/actuator/health
```

### OAuth client secret

If a GitHub or Google OAuth client secret needs to be rotated:

1. Rotate the secret with the OAuth provider.
2. Replace the corresponding backend environment variable.
3. Never place the client secret in the frontend.
4. Redeploy or restart the backend.
5. Verify login through the affected provider.

Backend OAuth secret variables include:

```text
GITHUB_CLIENT_SECRET
GOOGLE_WEB_CLIENT_SECRET
```

## 13. Find production logs

Open the affected deployed service and inspect its logs.

For backend problems, check for:

- application startup failures
- database connection failures
- authentication or authorization failures
- request failures
- deployment failures

If a request ID is available in the backend logs, use it to locate the request
involved in the failure.

Never copy secrets or complete authentication tokens into GitHub issues, pull
requests, or troubleshooting documentation.

## 14. Database unreachable

Possible signs of a database problem include:

- backend startup failure
- database connection errors in backend logs
- API operations requiring database access failing
- unhealthy application behavior

Check:

1. Confirm the hosted database is available.
2. Check backend logs for database connection errors.
3. Confirm the backend database environment variables are present.
4. Confirm database credentials were not accidentally changed or rotated.
5. Confirm the backend can reach the database host.

Do not replace production database credentials with local-development
credentials.

After database connectivity is restored, verify:

```bash
curl https://<backend-host>/actuator/health
```

Then verify a normal API operation through the frontend.

## Troubleshooting

### The frontend cannot reach the API

Confirm the backend health request succeeds and the frontend `.env` contains:

```env
EXPO_PUBLIC_API_URL=http://localhost:8080
```

Verify the local backend:

```bash
curl http://localhost:8080/actuator/health
```

Restart Expo with `npx expo start --web --clear` after changing `.env`.

### Port 8080 or 8081 is already in use

Stop the other process using that port. Keep Expo on port `8081` because the
backend's default CORS configuration allows that origin.

### Packages are missing or inconsistent

Run `npm ci` again. Use the committed `package-lock.json`; do not replace it.

### Docker or backend tests fail

Confirm Docker Desktop is running and `docker ps` succeeds. For backend test
failures, also confirm `java -version` reports Java 21.

### Backend has no datasource configured

Running the backend directly without the database configuration can cause a
datasource startup error.

Use the Docker Compose development stack:

```bash
docker compose up --build
```

This starts the backend with the local PostgreSQL development environment.

### Android cannot reach localhost

Use `EXPO_PUBLIC_API_URL=http://10.0.2.2:8080` for an Android emulator and
restart Expo.

### OAuth login fails locally

Confirm:

- the local backend is running
- the frontend points to the local backend
- the provider client ID matches the frontend configuration
- the provider redirect URI matches the local frontend URL
- the backend has the required provider client secret

After changing `.env`, restart Expo:

```bash
npx expo start --web --clear
```

## Visitor command log

Record each command, its result, and any unclear instruction during testing.

| Command | Result | Notes or error |
| --- | --- | --- |
| `git clone .../Project3.git` |  |  |
| `git clone .../Project3-backend.git` |  |  |
| `docker compose up --build` |  |  |
| `curl http://localhost:8080/actuator/health` |  |  |
| `npm ci` |  |  |
| `npx expo start --web` |  |  |
| `npm test -- --runInBand` |  |  |
| `./gradlew clean check` |  |  |