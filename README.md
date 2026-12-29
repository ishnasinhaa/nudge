# Nudge

**Get unstuck on LeetCode without spoiling the answer.**

Nudge is a Chrome extension that gives AI hints in four levels. You start with a small push and only climb if you're still stuck. It's designed never to write the solution for you.

![Nudge showing a level 2 hint on the Sudoku Solver problem](docs/hint.png)

## The four levels

| Level | What you get |
|---|---|
| 1. Rephrase |  The problem in simpler words, with a tiny example |
| 2. Nudge |  One guiding question or key observation |
| 3. Approach |  The technique to use, and why it helps |
| 4. Steps |  The algorithm in plain English, with no code |

## Features

- Reads the problem from the LeetCode page, so there's nothing to copy
- Saves unlocked hints for each problem, so reopening one is instant
- Limits each user to 20 new hints a day, with a separate cap across all users
- Doesn't count a hint against you if the AI request fails

<img src="docs/popup.png" alt="The Nudge popup with four levels arranged like a staircase" width="700">

## How it works

```mermaid
flowchart LR
    A[LeetCode page] -->|title and description| B[Chrome extension]
    B -->|POST /api/hint| C[Spring Boot backend]
    C -->|prompt for the chosen level| D[Gemini API]
    D -->|hint| C
    C -->|hint| B
```

**Tech:** Java, Spring Boot 4, JavaScript, Chrome Manifest V3, Gemini API, Docker, Render

## Design decisions

- **The API key stays on the server.** Anyone can read the code inside an extension, so the extension only talks to my backend, and the backend talks to Gemini.
- **Each level has its own prompt.** Shared rules ban code at every level, and each level's prompt sets how much it may reveal.
- **The daily limit is kept in memory.** This keeps the backend simple, but counts reset when the server restarts. With more users, I'd move them to a database or Redis.
- **The popup expects a slow start.** The free server sleeps when idle, so the extension wakes it as soon as the popup opens and explains any wait.

## Run it locally

You need Java 17 or newer and a [Gemini API key](https://aistudio.google.com/).

**Backend** (Windows PowerShell):

```powershell
cd nudge-backend
$env:GEMINI_API_KEY="your-key"
.\mvnw.cmd spring-boot:run
```

Open `http://localhost:8080/api/hello` to check that it's running.

**Extension:**

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `extension` folder.
3. Open a LeetCode problem and click the Nudge icon.

The extension uses the hosted backend by default. To use your local one, change `BACKEND_URL` in `popup.js` to `http://localhost:8080/api/hint`, and add `http://localhost:8080/*` to `host_permissions` in `manifest.json`.

## API

`POST /api/hint` with an `X-Client-Id` header:

```json
{
  "title": "Two Sum",
  "description": "Given an array of integers...",
  "level": 2
}
```

| Status | Meaning |
|---|---|
| 200 | Returns `{ "hint": "..." }` |
| 400 | Missing or invalid input |
| 429 | Daily limit reached |

## What's next

- A floating panel that stays open while you code
- "Check my approach": describe your plan and find out if it would work

---

Nudge is an independent project and isn't affiliated with LeetCode.
