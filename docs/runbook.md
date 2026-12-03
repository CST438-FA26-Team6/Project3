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
java --version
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
```

Generate a development-only JWT signing key.

On Windows PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
:ToBase64String($bytes)
$rng.Dispose()
```

On macOS or Linux:

```bash
openssl rand -base64 32
```

Copy the generated value into the backend `.env`:

```env
APP_JWT_SECRET_BASE64=<generated-value>
```

Use this key only for local development. CI and production use separate JWT
signing keys.

Then start the backend:

```bash
docker compose up --build
```

Leave that terminal running. In another terminal, verify the API:

```bash
curl http://localhost:8080/actuator/health
```

Expected response:

```json
{"status":"UP"}
```

Load the backend seed data so the sample titles and demo account are
available:

```bash
docker compose exec -T db sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < scripts/seed.sql
```

Use these public demo credentials on the frontend login screen:

```text
Username: demo
Password: demo-password
```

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

The Jest command should report 15 passing suites and 60 passing tests.

Run the PRD-4 browser test and axe accessibility check:

```bash
npx playwright install chromium
npm run test:e2e
```

The Jest test suite should complete successfully. The web export should finish
successfully and create the ignored `dist` directory.

## 7. Run the backend checks

Keep Docker Desktop running:

```bash
cd /path/to/Project3-workspace/Project3-backend
./gradlew clean check
```

On Windows PowerShell:

```powershell
.\gradlew.bat clean check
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
curl http://localhost:8080/actuator/health
```

```text
https://anime-manga-tracker-api.onrender.com/actuator/health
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

## 12. Rotate a secret Frontend

Rotate a secret if it is exposed, committed, shared incorrectly, or otherwise
requires replacement.

### Step 1: Identify the exposed secret

Before rotating anything, identify which credential was reported as exposed.
Normally you would receive an initial alert, security notification,
secret-scanning result, or incident report with information needed to identify
the affected credential.

Examples:

- GitHub: Check the GitHub Secret Scanning alert to see which credential was detected.
- Google: Check the Google security notification or incident information to identify the affected credential.
- JWT signing key: Check the secret-scanning alert or incident report for `APP_JWT_SECRET_BASE64`.
- Database credential: Check the security alert or incident report to confirm that the production database credential is the affected secret.

Identify the leak:

```text
APP_JWT_SECRET_BASE64
GITHUB_CLIENT_SECRET
GOOGLE_WEB_CLIENT_SECRET
Database credential
```
For the complete secret-rotation procedure, follow the backend runbook:

https://github.com/CST438-FA26-Team6/Project3-backend/blob/main/docs/runbook.md

The backend runbook covers rotation for:

- `APP_JWT_SECRET_BASE64`
- `GITHUB_CLIENT_SECRET`
- `GOOGLE_WEB_CLIENT_SECRET`
- Supabase database credential

After the affected backend secret has been rotated and the backend has been
redeployed, verify that the frontend can still use the affected feature.

For GitHub or Google OAuth rotation, sign out and verify login through the
affected provider.

### APP_JWT_SECRET_BASE64

#### Step 1: Generate a replacement key

The backend uses HS256, so generate a new random 32-byte signing key and
encode it as Base64. HS256 requires at least 256 bits of key material.

On Windows PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
:ToBase64String($bytes)
$rng.Dispose()
```

On macOS/Linux:

```bash
openssl rand -base64 32
```

Copy the key without displaying or committing it.

#### Step 2: Paste the key into Render

1. Log in to Render and open the dashboard.
2. Select `anime-manga-tracker-api`.
3. Click Environment on the left panel.
4. Click Edit on the right of Environment Variables.
5. Find `APP_JWT_SECRET_BASE64`.
6. Replace the old value with the newly generated key.
7. Click Save and Deploy.

### GITHUB_CLIENT_SECRET

#### Step 1: Generate a new secret

1. Open the GitHub OAuth application.
2. Sign in to GitHub with the account that owns the OAuth application.
3. Open Settings.
4. Open Developer settings.
5. Select OAuth Apps.
6. Select Anime and Manga Tracker.
7. In the client-secret section, press Generate a new client secret.
8. Copy the new secret without displaying or committing it.

#### Step 2: Paste the secret into Render

1. Log in to Render and open the dashboard.
2. Select `anime-manga-tracker-api`.
3. Click Environment on the left panel.
4. Click Edit on the right of Environment Variables.
5. Find `GITHUB_CLIENT_SECRET`.
6. Replace the old value with the newly generated secret.
7. Click Save and Deploy.

### GOOGLE_WEB_CLIENT_SECRET

#### Step 1: Generate a new secret

1. Sign in to the Google Cloud Console.
2. Select the Google Cloud project Anime and Manga Tracker.
3. Click Clients on the left.
4. Find Anime Manga Tracker Web.
5. Find Client secrets.
6. Find the old Client Secret and press the trash icon to remove it.
7. Press the add button to generate a new secret.
8. Copy the new secret without displaying or committing it.

#### Step 2: Paste the secret into Render

1. Log in to Render and open the dashboard.
2. Select `anime-manga-tracker-api`.
3. Click Environment on the left panel.
4. Click Edit on the right of Environment Variables.
5. Find `GOOGLE_WEB_CLIENT_SECRET`.
6. Replace the old value with the newly generated secret.
7. Click Save and Deploy.

### Database credential

#### Step 1: Generate a new Supabase database password

1. Sign in to the Supabase Dashboard.
2. Select the project Project 3.
3. Select AnimeTracker.
4. On the left side, go to Database.
5. Select Settings under Configuration.
6. Under Database Settings, find Database access and Password access.
7. Press the button to reset the password.
8. Copy the new password without displaying or committing it.

#### Step 2: Update Render

1. Log in to Render and open the dashboard.
2. Select `anime-manga-tracker-api`.
3. Click Environment on the left panel.
4. Click Edit on the right of Environment Variables.
5. Find the database environment variable or variables currently used by the production backend.
6. Update the existing database configuration with the new Supabase password.
7. Click Save and Deploy.

### For each secret after replacing it

Wait for the Render deployment to finish.

Verify:

```text
https://anime-manga-tracker-api.onrender.com/actuator/health
```

Confirm the backend reports:

```json
{"status":"UP"}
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

### What the failure may look like

If the production database cannot be reached, one or more of the following may
happen:

- the backend fails to start
- Render reports that the service is unavailable or unhealthy
- `/actuator/health` reports `"status":"DOWN"`
- database-backed API requests return a server error
- the frontend cannot load database-backed data
- Render logs show a database connection or authentication error

The exact HTTP status depends on where the database failure occurs. A database
problem does not normally result in `404 Not Found`. Check both the health
endpoint and the Render logs instead of relying on one specific HTTP status.

### Step 1: Check Supabase

1. Sign in to the Supabase Dashboard.
2. Select the project `Project 3`.
3. Select `AnimeTracker`.
4. Confirm the hosted database is available.
5. Check for any database warnings or errors.

### Step 2: Check the backend in Render

1. Sign in to Render.
2. Open `anime-manga-tracker-api`.
3. Open Logs.
4. Look for database connection or authentication errors.
5. If the backend failed during startup, check the startup logs for the database
   error.

### Step 3: Check the database configuration

1. In `anime-manga-tracker-api`, open Environment.
2. Confirm the backend database environment variable or variables are present.
3. Confirm the production database configuration has not been accidentally
   removed or changed.
4. If the Supabase database password was recently rotated, confirm the Render
   database configuration was also updated with the new credential.
5. Confirm the backend can reach the database host.

Do not replace production database credentials with local-development
credentials.

### Step 4: Check whether the backend recovered

After correcting the database problem, verify the production backend:

```text
https://anime-manga-tracker-api.onrender.com/actuator/health
```

Expected result after recovery:

```json
{"status":"UP"}
```

If the backend still cannot connect, return to the Render logs and check the
current database error.

### Step 5: Verify a normal API operation

After database connectivity is restored:

1. Open the production frontend.
2. Sign in normally.
3. Perform a normal API operation that requires database access.
4. Confirm the operation succeeds.

If the health endpoint reports `UP` but database-backed API operations still
fail, check the Render logs for the failing request.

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

### Dependabot backend checks fail at JWT startup

If a Dependabot pull request fails with an error that
`APP_JWT_SECRET_BASE64` does not decode to at least 32 bytes, confirm the
backend repository has an `APP_JWT_SECRET_BASE64` Dependabot secret containing
the CI-only signing key.

Do not use the Render production JWT key for this purpose.

### Android cannot reach localhost

Keep the frontend `.env` set to:

```env
EXPO_PUBLIC_API_URL=http://localhost:8080
```

The API client automatically uses `10.0.2.2` when running in an Android
emulator. Web continues to use `localhost`.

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