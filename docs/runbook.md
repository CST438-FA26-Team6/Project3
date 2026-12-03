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

## Production dry runs

The following dry runs use the deployed frontend and backend services:

- Frontend: https://anime-manga-tracker.onrender.com/
- Backend: https://anime-manga-tracker-api.onrender.com/

Never place passwords, application tokens, OAuth secrets, JWT signing keys, or
database credentials in screenshots, recordings, GitHub, documentation, or
chat.

### Dry Run 1: Non-owner resource request

**Frontend issue:** https://github.com/CST438-FA26-Team6/Project3/issues/100

**Backend issue:** https://github.com/CST438-FA26-Team6/Project3-backend/issues/75

Person A creates a library entry. Person B then attempts to update Person A's
entry through the deployed Render API. Use two different Google accounts and
separate browser sessions.

#### Person A

1. Open the deployed frontend in a normal browser window.
2. Open the browser developer tools and select the Network tab.
3. Sign in with Person A's Google account.
4. Find the request to /auth/google and open its Response tab.
5. Copy only the token value, without its quotation marks.
6. Store it without displaying it:

    read -s PERSON_A_TOKEN

7. Find a title:

    curl -sS "https://anime-manga-tracker-api.onrender.com/api/titles?query=Cowboy" -H "Authorization: Bearer $PERSON_A_TOKEN"

8. Set the returned title ID. The demonstrated title ID was 15:

    TITLE_ID=15

9. Create the library entry:

    curl -sS -X POST "https://anime-manga-tracker-api.onrender.com/api/library" -H "Authorization: Bearer $PERSON_A_TOKEN" -H "Content-Type: application/json" -d "{\"titleId\":$TITLE_ID,\"status\":\"WATCHING\"}"

The demonstrated response was:

    {"id":3,"titleId":15,"title":"Cowboy Bebop","mediaType":"ANIME","status":"WATCHING","progress":0,"total":null,"rating":null}

Set the returned entry ID:

    ENTRY_ID=3

#### Person B

1. Open the deployed frontend in an incognito window or another browser.
2. Open the browser developer tools and select the Network tab.
3. Sign in with Person B's Google account.
4. Find the request to /auth/google and open its Response tab.
5. Copy only the token value, without its quotation marks.
6. Store it without displaying it:

    read -s PERSON_B_TOKEN

7. Attempt to update Person A's entry:

    curl -i -X PATCH "https://anime-manga-tracker-api.onrender.com/api/library/$ENTRY_ID" -H "Authorization: Bearer $PERSON_B_TOKEN" -H "Content-Type: application/json" -d '{"status":"COMPLETED","progress":0,"rating":1}'

The response should return HTTP 404 and report that the library entry was not
found. Returning 404 prevents Person B from learning whether another user's
private resource exists.

If creation returns 409, choose a title that is not already in Person A's
library. If either request returns 401, sign in again and copy a new token.

Remove both tokens after the demonstration:

    unset PERSON_A_TOKEN PERSON_B_TOKEN

### Dry Run 2: Roll back production and deploy forward

**Frontend issue:** https://github.com/CST438-FA26-Team6/Project3/issues/101

**Backend issue:** https://github.com/CST438-FA26-Team6/Project3-backend/issues/76

Before starting, notify the team, confirm that no one else is deploying, and
confirm that the current and previous releases do not contain incompatible
database changes. Do not change any Render environment variables.

#### Roll back

1. Open the anime-manga-tracker-api service in Render.
2. Open the Deploys page.
3. Record the commit ID of the current live deployment.
4. Find the previous successful deployment and select Rollback.
5. On the confirmation page, select Rollback to this deploy.
6. Wait for the rollback deployment to report Live.
7. Confirm that the previous commit is now live.
8. Check production health:

    curl -i https://anime-manga-tracker-api.onrender.com/actuator/health

The response should return HTTP 200 with:

    {"status":"UP"}

Open the deployed frontend and confirm it can reach the backend.

#### Deploy forward

1. Return to the backend service's Deploys page.
2. Open Manual Deploy and select Deploy latest commit.
3. Confirm the deployment and wait for it to report Live.
4. Confirm that the live commit matches the commit recorded before rollback.
5. Check production health again:

    curl -i https://anime-manga-tracker-api.onrender.com/actuator/health

6. Confirm the response returns HTTP 200 with {"status":"UP"}.
7. Open the frontend and verify it can reach the backend.
8. Open the service Settings page and turn automatic deploys back on if the
   dashboard rollback disabled them.

If the previous release fails, immediately use Manual Deploy > Deploy latest
commit and verify the health endpoint again.

### Dry Run 3: Health endpoint and request log

**Frontend issue:** https://github.com/CST438-FA26-Team6/Project3/issues/102

**Backend issue:** https://github.com/CST438-FA26-Team6/Project3-backend/issues/77

1. Open the anime-manga-tracker-api service in Render.
2. Open the Logs page.
3. Request production health:

    curl -i https://anime-manga-tracker-api.onrender.com/actuator/health

4. Confirm the response returns HTTP 200 with:

    {"status":"UP"}

5. Return to Render Logs and search for /actuator/health.
6. Confirm the matching line resembles:

    HTTP request method=GET path=/actuator/health status=200 durationMs=4

The duration will vary. The log must include the method, path, status, and
duration without exposing authorization tokens, passwords, query parameters,
or other secrets.

If the service is sleeping, wait for it to start and repeat the request. If the
health request succeeds but no log appears, confirm that Render deployed the
commit containing RequestLoggingFilter, refresh the logs, and repeat the
request.

### Dry Run 4: Revoke administrator access

**Frontend issue:** https://github.com/CST438-FA26-Team6/Project3/issues/103

**Backend issue:** https://github.com/CST438-FA26-Team6/Project3-backend/issues/78

Use two different accounts that initially have the ADMIN role.

#### Confirm Person B is an administrator

1. Sign in as Person B through the deployed frontend.
2. Open developer tools and select the Console tab.
3. Run:

    fetch('https://anime-manga-tracker-api.onrender.com/api/admin/users', { headers: { Authorization: 'Bearer ' + localStorage.getItem('app_jwt') } }).then(response => console.log('Admin endpoint status:', response.status))

4. Confirm the console reports:

    Admin endpoint status: 200

Do not paste tokens or secret keys into the console.

#### Revoke Person B

1. Sign in as Person A.
2. Open Settings and find Person B in the user list.
3. Select Revoke Admin and confirm the action.
4. Confirm that Person B's displayed role is USER.
5. Have Person B log out and sign in again so the new token contains the
   updated role.
6. As Person B, repeat the admin endpoint request in the Console.
7. Confirm the request returns HTTP 403 and the console reports:

    Admin endpoint status: 403

Related backend test:

https://github.com/CST438-FA26-Team6/Project3-backend/blob/main/src/test/kotlin/com/cst438/team6/project3/user/AdminUserApiIntegrationTest.kt

### Dry Run 5: Rotate a leaked secret

**Frontend issue:** https://github.com/CST438-FA26-Team6/Project3/issues/104

**Backend issue:** https://github.com/CST438-FA26-Team6/Project3-backend/issues/79

**Frontend PR:** https://github.com/CST438-FA26-Team6/Project3/pull/109

**Backend PR:** https://github.com/CST438-FA26-Team6/Project3-backend/pull/82

First identify the exposed credential from the security alert, secret-scanning
result, or incident report. Possible credentials include:

- APP_JWT_SECRET_BASE64
- GITHUB_CLIENT_SECRET
- GOOGLE_WEB_CLIENT_SECRET
- Production database password

Never display or record the old or replacement value.

#### Rotate APP_JWT_SECRET_BASE64

Generate a new 32-byte Base64 key.

Windows PowerShell:

    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    [Convert]::ToBase64String($bytes)
    $rng.Dispose()

macOS or Linux:

    openssl rand -base64 32

Update the key in each required location:

1. In Render, open anime-manga-tracker-api > Environment.
2. Replace APP_JWT_SECRET_BASE64 and select Save and Deploy.
3. In the backend GitHub repository, open Settings > Secrets and variables >
   Actions and replace the APP_JWT_SECRET_BASE64 repository secret.
4. Open Settings > Secrets and variables > Dependabot and replace the
   APP_JWT_SECRET_BASE64 Dependabot secret with a separate CI-only key.
5. Replace the value in the local backend .env file. Never commit .env.
6. Restart local development if it also needs verification:

    docker compose down
    docker compose up --build

Rotating the production JWT key invalidates existing application tokens. Users
must sign in again.

#### Rotate GITHUB_CLIENT_SECRET

1. Sign in to the GitHub account that owns the OAuth application.
2. Open Settings > Developer settings > OAuth Apps.
3. Select Anime and Manga Tracker.
4. Generate and copy a new client secret.
5. Replace GITHUB_CLIENT_SECRET in the Render environment and select Save and
   Deploy.
6. Replace GITHUB_CLIENT_SECRET in the local backend .env file without
   committing it.
7. Verify GitHub sign-in after deployment.

#### Rotate GOOGLE_WEB_CLIENT_SECRET

1. Sign in to Google Cloud Console.
2. Select the Anime and Manga Tracker project.
3. Open Clients and select Anime Manga Tracker Web.
4. Generate a replacement client secret and retire the exposed secret.
5. Replace GOOGLE_WEB_CLIENT_SECRET in the Render environment and select Save
   and Deploy.
6. Replace GOOGLE_WEB_CLIENT_SECRET in the local backend .env file without
   committing it.
7. Verify Google sign-in after deployment.

#### Rotate the production database password

1. Sign in to Supabase and select Project 3 > AnimeTracker.
2. Open Database > Settings.
3. Reset the database password and securely copy the replacement.
4. In Render, open anime-manga-tracker-api > Environment.
5. Replace the production database password in the applicable database
   environment variable.
6. Select Save and Deploy.

After rotating any production secret, wait for Render to finish deploying and
check:

    curl -i https://anime-manga-tracker-api.onrender.com/actuator/health

Confirm the backend returns HTTP 200 with {"status":"UP"}. Also verify the
affected login provider or database-backed operation.

### Dry Run 6: Database unreachable

**Frontend issue:** https://github.com/CST438-FA26-Team6/Project3/issues/105

**Backend issue:** https://github.com/CST438-FA26-Team6/Project3-backend/issues/80

**Backend PR:** https://github.com/CST438-FA26-Team6/Project3-backend/pull/83

Possible signs of a database problem include:

- Backend startup failure
- Database connection errors in Render logs
- Database-backed API operations failing
- Unhealthy application behavior

#### Check Supabase

1. Sign in to Supabase.
2. Select Project 3 > AnimeTracker.
3. Confirm that the project and database are available.
4. Check for database warnings or errors.

#### Check Render

1. Open the anime-manga-tracker-api service.
2. Open Logs.
3. Look for database connection or authentication failures.
4. If startup failed, inspect the startup logs for the database error.

#### Check production database configuration

1. Open the service's Environment page.
2. Confirm that all database environment variables are present.
3. Confirm that the production values were not accidentally removed or
   changed.
4. If the Supabase password was rotated, confirm that Render was updated with
   the replacement.

Never expose the production password or complete connection information. Do
not replace production database credentials with local-development values.

#### Verify recovery

1. After correcting the database configuration, check production health:

    curl -i https://anime-manga-tracker-api.onrender.com/actuator/health

2. Confirm the response returns HTTP 200 with:

    {"status":"UP"}

3. Open the deployed frontend and sign in with a test account.
4. Perform a database-backed operation, such as searching for a title or
   updating a library entry.
5. Confirm the operation succeeds without a database error.

Dry Run 6 is complete when the database is available, production health
reports UP, and a normal database-backed operation succeeds.

