# Demo for Final Presentation

## Links

- Frontend Repository: https://github.com/CST438-FA26-Team6/Project3
- Backend Repository: https://github.com/CST438-FA26-Team6/Project3-backend
- Production Web App: https://anime-manga-tracker.onrender.com/
- Swagger UI: https://anime-manga-tracker-api.onrender.com/swagger-ui/index.html

---

## Introduction

**Emiliano:**  
Hello, we are Team 6, and the app we made is called Anime Manga Tracker.

**Luis:**  
My name is Luis Cortes, and I worked on PRD-5 and PRD-6, which covered a way to mark your progress in the library as complete, in progress, etc., and also allows you to filter through your library.

**Emiliano:**  
My name is Emiliano, and I worked on PRD-3, PRD-4, and PRD-7, covering title search, adding titles to My Library, and using admin to update titles.

**Jessika:**  
My name is Jessika, and I worked on PRD-1 AUTH, PRD-2 USER, and PRD-8 ADMIN.

---

## Information

**Emiliano:**

- Issues: 72
- PRs: 100
- DB: Supabase
- Deployment: Render
- Number of repos: 2
- PRs per week: 24
- Routes: 16
- All 5 HTTP verbs used

### Luis

**About:**  
I did a total of 9 PRs and 9 commits, which include completing my PRDs that go over library filtering and the ability to change the progress and ratings in anime and manga.

**Vertical Slice:**  
For my vertical slice, I worked on PRD-5 and PRD-6, which focused on updating and filtering the user's anime and manga library.

For PRD-5, I worked on the Edit Library Screen and backend. I made sure users could change their anime or manga status, update their episode or chapter progress, and give ratings. I also made sure users couldn't enter invalid progress or change someone else's library.

For PRD-6, I worked on the backend library filter. This allows users to filter their anime and manga by statuses like Watching, Reading, Completed, or Dropped. The filter only shows titles with the selected status and only from the logged-in user's library.

**Testing:**  
I added tests to make sure updating and filtering worked correctly, and all my backend tests passed.

### Jessika

**About:**  
I did a total of 28 PRs and 36 commits.

**Vertical Slice:**  
Here is my vertical slice. As I said previously, I worked on Auth, User, and Admin.

For PRD-1, I worked on GitHub and Google Login. On the web, Google uses an OAuth authorization code with PKCE that the backend exchanges for an ID token, while Android receives a Google ID token directly through native Google Sign-In. GitHub uses the OAuth authorization-code flow with PKCE, and the backend exchanges the code with GitHub before creating or retrieving the user and issuing the app JWT.

For PRD-2, I worked on user settings. In the settings, you can see your profile and change/update your username. You can also delete your account, which deletes the user table, identity, and library associated with your account. You can also log out.

For PRD-8, I worked on admin settings. In the settings, you can add or revoke admin roles and see all users. Like a regular user, you can also update your username, delete your account, and log out.

### Emiliano

**About:**  
I completed 29 pull requests and 62 commits across our frontend and backend repositories. My contributions included title searching, library management, administrator title management, Docker setup, getting Swagger setup, onboarding instructions, and making sure we were ready for the dry runs.

**Vertical Slice:**  
My vertical slice was PRD-4. It covers the complete user workflow for adding a title to My Library. A signed-in user searches for an anime or manga, opens its details, chooses a tracking status, and adds it to their personal library.

The backend saves the entry with progress starting at zero, and the frontend refreshes My Library so the new title appears immediately. I also added automated tests that verify this workflow from the user interface through the API.

---

## Tests

**Jessika:**  
We had a total of 225 tests, with 85 frontend tests and 140 backend tests.

All tests passed.

Coverage: 90%

---

# Video Demo

**Luis:**  
In this video, we will cover both the web and the app.

We will first log in using Google. Here you can see some of the titles I already have, like Black Clover and Attack on Titan.

We will now be adding "Solo Leveling" using the Search button.

When you click, you will be routed to the SearchTitles screen.

Here, when I input "Solo", you can see that there are two results: Manga and Anime.

You can filter specifically by clicking on either Manga, Anime, or All. It automatically defaults to All.

Now we will select the anime one by clicking on "View."

Here in the Title screen, we can add this anime to our Library.

We can add tracking statuses like:

- Watching
- Plan to Watch
- Completed
- On Hold
- Dropped

The default tracking status is Watching, but we can also edit it after we add it to the Library.

If this was a Manga, the default would be Reading instead.

It will route back to the homepage once you click on Add to Library.

Here you can see that "Solo Leveling" was officially added to the Library.

You can now click on "Edit Entry" to change the status, add a rating, or add the number you are currently on.

We will now change the status to Watching, the number of episodes to 1, and the rating to 8 out of 10, then click on "Save Changes."

We will now click on "Edit Entry" again, but this time click on "Remove Title" to remove it from the Library.

As you can see, "Solo Leveling" was removed from our Library.

Now we will click on the gear, which will take us to Settings.

Here you have the username, email, and role.

As you can see, I am currently a user.

Below are a Logout button and a Delete Account button.

You are only able to change the username.

I will now change my username from "Jesscococ2" to "Jesscococ3", click "Save Profile", and log out.

As you can see now, the username is automatically "Jesscococ3."

Now I will log in on the web using GitHub.

We will now go to Settings. Here you can see that this user is an Admin.

In Admin Settings, unlike regular users, you can add titles, see all users, and revoke or add Admin roles.

You also have the same user settings, such as change username, logout, and delete account.

As you can see, the user "Jesscococ3"'s username was saved.

Note that you cannot change your current role.

Now we will go back to the App and delete the Google account, and log back in.

As you can see, the titles in the Library for "Jesscococ3" are now removed.

Back on the web, you can see that the user associated with the email is different.

We will now click on "Manage Titles."

We will search for "Death", and here we see two results for "Death Note."

We will edit the Anime from 37 episodes to 38. As you can see, it is updated.

Now we will search "Jojo" and delete the Manga entry for Jojo.

We will go back to Settings now and add the ADMIN role to the Google email used for the app.

We now go back to the home page and search for "Jojo." As you can see, there is only one result for the anime.

Now we will go back to the app and log in using Google login.

When we go to Settings, you can see that this user went from USER to ADMIN.

**END OF VIDEO**

---

## Planned vs. Shipped

**Jessika:**  
This is our original PRD. As you can see, we were able to meet all our product acceptance criteria. Our product is pretty much exactly as we planned.

---

**END OF DEMO**
