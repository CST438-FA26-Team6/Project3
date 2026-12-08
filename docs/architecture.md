# Architecture

## ERD

```text
+-----------------------------+        +------------------------------------------------+
|            User             |        |                     Titles                     |
+----------+------------+-----+        +----------+----------------------------+--------+
| Type     | Field      | Key |        | Type     | Field                      | Key    |
+----------+------------+-----+        +----------+----------------------------+--------+
| int      | User Id    | PK  |        | int      | TitleId                    | PK     |
| string   | username   |     |        | string   | name                       |        |
| string   | email      |     |        | string   | media_type                 |        |
| string   | role       |     |        | int      | total_episodes/chapters    |        |
+----------+------------+-----+        +----------+----------------------------+--------+
                          |                |
                          |                |            
                          \/              \/
                      +-----------------------------+
                      |           LIBRARY           |
                      +----------+------------+-----+
                      | Type     | Field      | Key |
                      +----------+------------+-----+
                      | int      | Entry Id   | PK  |
                      | int      | UserId     | FK  |
                      | int      | Title Id   | FK  |
                      | string   | status     |     |
                      | int      | progress   |     |
                      | int      | rating     |     |
                      +----------+------------+-----+
```

## C4 Level 1: System Context

```text
                         +--------------------+
                         |        User        |
                         +---------+----------+
                                   |
                                   | Uses
                                   v
                    +-----------------------------+
                    |     Anime/Manga Tracker     |
                    |                             |
                    | Authenticate, browse titles,|
                    | and manage personal library |
                    +------------+----------------+
                                 |
                    +------------+------------+
                    |                         |
                    | Authentication          | Authentication
                    v                         v
            +---------------+         +---------------+
            |    Google     |         |    GitHub     |
            |               |         |               |
            | Authentication|         | Authentication|
            |   Provider    |         |   Provider    |
            +---------------+         +---------------+
```

## C4 Level 2: Container Diagram

```text
                              +------------------+
                              |       User       |
                              +--------+---------+
                                       |
                              Uses     |     Uses
                         +-------------+-------------+
                         |                           |
                         v                           v
              +--------------------+      +--------------------+
              |     Web Client     |      |   Android Client   |
              |--------------------|      |--------------------|
              | React Native Web   |      | React Native       |
              | Expo               |      | Expo               |
              | TypeScript         |      | TypeScript         |
              +---------+----------+      +----------+---------+
                        |                            |
                        | HTTPS / JSON / JWT         |
                        |                            |
                        +-------------+--------------+
                                      |
                                      v
                           +----------------------+
                           |     Backend API      |
                           |----------------------|
                           | Kotlin               |
                           | Spring Boot          |
                           |                      |
                           | Authentication       |
                           | Users                |
                           | Titles               |
                           | Library              |
                           | Authorization        |
                           +----+------------+----+
                                |            |
                    PostgreSQL  |            | Authentication
                                |            |
                                v            |
                     +-------------------+    |
                     |     Database      |    |
                     |-------------------|    |
                     | PostgreSQL        |    |
                     | Supabase          |    |
                     |                   |    |
                     | Users             |    |
                     | Identities        |    |
                     | Titles            |    |
                     | Library Entries   |    |
                     +-------------------+    |
                                              |
                             +----------------+----------------+
                             |                                 |
                             v                                 v
                    +------------------+              +------------------+
                    |      Google      |              |      GitHub      |
                    |------------------|              |------------------|
                    | Authentication   |              | Authentication   |
                    | Provider         |              | Provider         |
                    +------------------+              +------------------+
```

### External Authentication Providers

**Google**
- Provides Google authentication.
- Web authentication uses the OAuth authorization code flow.
- Android uses Google Sign-In and provides an ID token to the backend.
- The backend exchanges or verifies Google authentication credentials.

**GitHub**
- Provides GitHub OAuth authentication.
- The backend exchanges the authorization code with GitHub and retrieves the authenticated user's identity information.

---

## Local Development

For local development, Docker Compose runs:

- The Spring Boot API
- A PostgreSQL 17 database container

The web and Android clients connect to the Spring Boot API. The API connects to the local PostgreSQL database instead of the deployed database.
