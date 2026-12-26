const BACKEND_URL = "http://localhost:8080/api/hint";
const TIMEOUT_MS = 90_000;     // give up after 90 seconds
const SLOW_MESSAGE_MS = 6_000; // after 6 seconds, explain the wait

const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const hintBox = document.getElementById("hint");
const statusText = document.getElementById("status");
const buttons = document.querySelectorAll(".level-btn");

let storageKey = null; // e.g. "progress:two-sum"
let hints = {};        // e.g. { 1: "Imagine you have...", 2: "What if..." }

// ---------- Part 1: getting a hint ----------

buttons.forEach(button => {
  button.addEventListener("click", () => {
    const level = Number(button.dataset.level);
    getHint(level);
  });
});

async function getClientId() {
  const saved = await chrome.storage.local.get("clientId");
  if (saved.clientId) return saved.clientId;

  const clientId = crypto.randomUUID();
  await chrome.storage.local.set({ clientId });
  return clientId;
}

async function getHint(level) {
  // Already unlocked: show the saved hint without calling the backend
  if (hints[level]) {
    showHint(hints[level]);
    return;
  }

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();

  if (!title || !description) {
    showError("Please enter the problem title and description.");
    return;
  }

  showHint("Thinking...");
  setButtonsDisabled(true);
  const slowTimer = setTimeout(
    () => showHint("Still working. The server may be waking up, so keep this popup open..."),
    SLOW_MESSAGE_MS
  );

  try {
    const response = await fetch(BACKEND_URL, {
      method: "POST",
            headers: {
        "Content-Type": "application/json",
        "X-Client-Id": await getClientId()
      },
      body: JSON.stringify({ title, description, level }),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => null);
      showError(errorMessage(response.status, error?.message));
      return;
    }

    const data = await response.json();
    showHint(data.hint);
    await saveHint(level, data.hint);
  } catch (e) {
    if (e.name === "TimeoutError") {
      showError("The server took too long. Please try again.");
    } else {
      showError("Could not reach the Nudge backend. Is it running?");
    }
  } finally {
    clearTimeout(slowTimer);
    setButtonsDisabled(false);
  }
}

function errorMessage(status, backendMessage) {
  if (status === 400) return backendMessage || "Some problem details are missing or invalid.";
  if (status === 429) return backendMessage || "Hint limit reached. Please try again later.";
  return "The server had a problem. Please try again.";
}

function showHint(text) {
  hintBox.classList.remove("error");
  hintBox.textContent = text;
}

function showError(text) {
  hintBox.classList.add("error");
  hintBox.textContent = text;
}

function setButtonsDisabled(disabled) {
  buttons.forEach(button => button.disabled = disabled);
}

// ---------- Part 2: remembering hints for each problem (new) ----------

async function loadProgress(url) {
  // "https://leetcode.com/problems/two-sum/description/" -> "two-sum"
  const slug = new URL(url).pathname.split("/")[2];
  if (!slug) return;

  storageKey = "progress:" + slug;
  const saved = await chrome.storage.local.get(storageKey);
  hints = saved[storageKey] ?? {};
  markUsedLevels();
}

async function saveHint(level, hint) {
  if (!storageKey) return; // typed in by hand, so there's no problem to save under

  hints[level] = hint;
  markUsedLevels();
  try {
    await chrome.storage.local.set({ [storageKey]: hints });
  } catch (e) {
    console.warn("Could not save the hint", e);
  }
}

function markUsedLevels() {
  buttons.forEach(button => {
    button.classList.toggle("used", Boolean(hints[button.dataset.level]));
  });
}

// If you type a different title, the saved hints no longer match it
titleInput.addEventListener("input", () => {
  storageKey = null;
  hints = {};
  markUsedLevels();
});

// ---------- Part 3: reading the problem from the LeetCode page ----------

// This function runs INSIDE the LeetCode page, not in the popup.
function readProblemFromPage() {
  const title = document.title.replace(/\s*-\s*LeetCode\s*$/, "").trim();
  const descriptionElement = document.querySelector('[data-track-load="description_content"]');

  let description = "";
  if (descriptionElement) {
    const copy = descriptionElement.cloneNode(true);
    copy.querySelectorAll("sup").forEach(sup => {
      sup.textContent = "^" + sup.textContent;
    });
    description = copy.textContent.replace(/\s+/g, " ");
  } else {
    description = document.querySelector('meta[name="description"]')?.content ?? "";
  }

  return { title, description: description.trim().slice(0, 4000) };
}

async function loadProblem() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.url?.startsWith("https://leetcode.com/problems/")) {
    statusText.textContent = "Open a LeetCode problem to auto-fill, or type it in below.";
    return;
  }

  try {
    await loadProgress(tab.url);

    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: readProblemFromPage
    });
    const problem = injection.result;

    if (problem.title) titleInput.value = problem.title;
    if (problem.description) descriptionInput.value = problem.description;

    statusText.textContent = problem.description
      ? "Loaded from page: " + problem.title
      : "Couldn't read the description. Wait for the page to load, then reopen Nudge.";
  } catch (e) {
    statusText.textContent = "Couldn't read this page. Try refreshing it, then reopen Nudge.";
  }
}

loadProblem();