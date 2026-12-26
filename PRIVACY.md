# Nudge Privacy Policy

Last updated: 27 December 2026

Nudge is a Chrome extension that gives AI hints for LeetCode problems.

## What Nudge uses

- **The problem's title and description.** Nudge reads these from the LeetCode page when you open the popup. They're only sent when you ask for a new hint, along with any edits you make.
- **The hint level you choose.**
- **A random ID.** Nudge creates this to count your daily hints. It doesn't contain your name, email or LeetCode account.

Nudge doesn't read your code, your submissions, your LeetCode account or your browsing history.

## Where it goes

- **Nudge's server**, hosted by Render, receives your request. It keeps your random ID and hint count in memory for the daily limit, and doesn't save the problem or the hint. Opening the popup also contacts the server to wake it up. Like any web host, Render can see technical details such as your IP address.
- **Google's Gemini API** receives the problem and hint level to write the hint. It doesn't receive your random ID. Nudge currently uses Gemini's free tier, so Google may use this content to improve its products, and human reviewers may read it. **Don't type personal or confidential information into Nudge.**

Nudge doesn't sell your data or use it for advertising.

## What stays on your device

Your saved hints and random ID are stored in Chrome on your computer. Removing Nudge deletes them.

## Age

Nudge is intended for people aged 18 and over.

## Contact

Questions? Open an issue at https://github.com/ishnasinhaa/nudge/issues

If this policy changes, the new version will be posted on this page.