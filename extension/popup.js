const BACKEND_URL = "https://nudge-backend-rx6b.onrender.com/api/hint";
const TIMEOUT_MS = 90_000;     // give up after 90 seconds
const SLOW_MESSAGE_MS = 6_000; // after 6 seconds, explain the wait

const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const hintBox = document.getElementById("hint");
const statusText = document.getElementById("status");
const buttons = document.querySelectorAll(".level-btn");
const problemName = document.getElementById("problem-name");
const editor = document.getElementById("editor");
const hintCard = document.getElementById("hint-card");
const hintHeader = document.getElementById("hint-header");
const hintLabel = document.getElementById("hint-label");
const copyButton = document.getElementById("copy");
const loadingDots = document.getElementById("loading");

const LEVEL_NAMES = { 1: "Rephrase", 2: "Nudge", 3: "Approach", 4: "Steps" };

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
  markActiveLevel(level);

  // Already unlocked: show the saved hint without calling the backend
  if (hints[level]) {
    showHint(hints[level], level);
    return;
  }

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();

  if (!title || !description) {
    showError("Please enter the problem title and description.");
    editor.open = true;
    return;
  }

  showLoading("Thinking...");
  setButtonsDisabled(true);
  const slowTimer = setTimeout(
    () => showLoading("Still working. The server may be waking up, so keep this popup open..."),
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
    showHint(data.hint, level);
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

function showHint(text, level) {
  hintCard.classList.remove("error");
  loadingDots.hidden = true;
  hintHeader.hidden = false;
  hintLabel.textContent = `Level ${level}: ${LEVEL_NAMES[level]}`;
  copyButton.textContent = "Copy";
  hintBox.textContent = text;
}

function showLoading(text) {
  hintCard.classList.remove("error");
  loadingDots.hidden = false;
  hintHeader.hidden = true;
  hintBox.textContent = text;
}

function showError(text) {
  hintCard.classList.add("error");
  loadingDots.hidden = true;
  hintHeader.hidden = true;
  hintBox.textContent = text;
}

function showStatus(text) {
  statusText.textContent = text;
  statusText.hidden = !text; // an empty message takes up no space
}

function markActiveLevel(level) {
  buttons.forEach(button => {
    button.classList.toggle("active", Number(button.dataset.level) === level);
  });
}

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(hintBox.textContent);
    copyButton.textContent = "Copied";
  } catch (e) {
    copyButton.textContent = "Couldn't copy";
  }
});

function setButtonsDisabled(disabled) {
  buttons.forEach(button => button.disabled = disabled);
}

// ---------- Part 2: remembering hints for each problem ----------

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
  problemName.textContent = titleInput.value.trim() || "No problem loaded";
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
    showStatus("Open a LeetCode problem to auto-fill, or type it in below.");
    editor.open = true;
    return;
  }

  try {
    await loadProgress(tab.url);

    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: readProblemFromPage
    });
    const problem = injection.result;

    if (problem.title) {
      titleInput.value = problem.title;
      problemName.textContent = problem.title;
    }
    if (problem.description) descriptionInput.value = problem.description;

    if (!problem.description) {
      showStatus("Couldn't read the description. Wait for the page to load, then reopen Nudge.");
      editor.open = true;
    }
  } catch (e) {
    showStatus("Couldn't read this page. Try refreshing it, then reopen Nudge.");
    editor.open = true;
  }
}

loadProblem();
// Wake the server early, so the first hint comes sooner
fetch(BACKEND_URL.replace("/api/hint", "/api/hello")).catch(() => {});