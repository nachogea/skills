---
name: visual-qa
description: Verify and record browser-based QA evidence for a change or pull request using Playwright CLI and FFmpeg. Use when asked for a visual QA recording, subtitled walkthrough, or PR video evidence.
---

# Visual QA evidence

Exercise the real user journey and record the observed result. Derive checks and the shot list from the request and change without silently broadening scope. Track every requested check as **passed**, **failed**, or **inconclusive** with supporting evidence.

## Guardrails

- **Isolation:** Default to a Playwright-managed, isolated, headless Chromium session via a temporary config. Never attach to an existing browser, persistent profile, CDP endpoint, or existing auth state unless the user explicitly asks. Use a separately launched isolated headed session only when requested or necessary, and disclose if headless behavior differs. Native dialogs and desktop surfaces are outside browser-only recordings.
- **Hands off user state:** Never restart or stop the user's services. Always close only this run's browser session (even on failure). Remove only fixtures, credentials, and flags created by this run; keep evidence artifacts intact after cleanup.
- **Privacy:** Use demo data, avoid recording secrets or customer data, and inspect all artifacts before sharing.
- **Honesty:** Pointers, highlights, and caption bubbles are recording decorations, not application behavior. Assert against the real UI separately, keep failures visible, distinguish scripted replays from earlier exploration, and never imply an unverified pass.

## 1. Prepare and authenticate

1. Follow project instructions for local startup, auth, data, and browser testing. Confirm the app URL, running checkout/commit, and that the specific feature content has loaded (a reachable server or nav bar alone is not readiness).
2. Create a unique run directory outside tracked files (`<run-dir>`). Plan any fixture setup and cleanup before creating data, recording IDs and changed flags.
3. Verify tools: `playwright-cli --version`, `ffmpeg -version`, `ffprobe -version`. Playwright may need its own browser/FFmpeg (`playwright-cli --help install-browser`; installing may prune unused browser caches).
4. Write `<run-dir>/cli.config.json` with `"outputDir"` set to `<run-dir>` so repo/global defaults cannot attach to another browser and snapshots/traces stay out of the repo (still pass absolute paths to `video-start`, since relative video paths resolve against the working directory):

```json
{"outputDir":"<run-dir>","browser":{"browserName":"chromium","isolated":true,"launchOptions":{"headless":true},"contextOptions":{"viewport":{"width":1280,"height":720},"screen":{"width":1280,"height":720}}}}
```

5. Open the app in a unique session and authenticate without recording secrets:

```sh
playwright-cli -s=<session> open <app-url> --config=<run-dir>/cli.config.json
playwright-cli -s=<session> snapshot
```

Verify the active identity and permissions (do not assume a dev sign-in or masquerade applied them). If a human must sign in, request takeover while keeping the session isolated.

## 2. Preflight the recording

Before recording the real flow, run a short disposable recording using the **same** video and annotation flags and a harmless action (never a production-changing action). Start with `--size=1280x720` so Chromium does not downscale to `800x450`:

```sh
playwright-cli -s=<session> video-start <run-dir>/preflight.webm --size=1280x720
playwright-cli -s=<session> video-show-actions --duration=1000 --point-style="width: 24px; height: 24px; border-radius: 50%; background: rgba(127, 70, 235, 0.45)" --highlight-style="outline: 3px solid #7f46eb" --title-style="display: none"
# Perform one harmless click/hover and pause ~1s.
playwright-cli -s=<session> video-stop
ffprobe -v error -show_entries stream=width,height -show_entries format=duration -of default=nw=1 <run-dir>/preflight.webm
ffmpeg -loglevel error -y -i <run-dir>/preflight.webm -vf "fps=1,scale=640:-1,tile=3x1" -frames:v 1 <run-dir>/preflight-strip.png
```

Inspect `preflight-strip.png` (a single frame at `t=0` misses the pointer and highlight): confirm crisp framing, visible pointer and click highlight, readable layout, and no gray padding. If `--size=1280x720` still produces gray bars, omit `--size` (or switch to a separately launched isolated headed session) and preflight again. Adjust or disable annotations if they obscure the UI.

## 3. Record the journey

Clear auth/preflight console and network logs, then start **video before tracing** so `video-start --size=1280x720` initializes the screencast at full 720p (starting `tracing-start` first locks Playwright's screencast to `800x450` and causes gray padding). Drive the flow with real user-facing controls, readable pauses, snapshots, and stable accessible selectors (not stale refs). Scope negative text checks to the target component. Independently read back persistent side effects when relevant.

```sh
playwright-cli -s=<session> requests --clear
playwright-cli -s=<session> console --clear
playwright-cli -s=<session> video-start <run-dir>/raw.webm --size=1280x720
playwright-cli -s=<session> tracing-start
playwright-cli -s=<session> video-show-actions --duration=1000 --point-style="width: 24px; height: 24px; border-radius: 50%; background: rgba(127, 70, 235, 0.45)" --highlight-style="outline: 3px solid #7f46eb" --title-style="display: none"
# video-show-actions enables the animated pointer by default (do not pass --cursor=pointer).
# Add --cursor on video-start only as a multi-tab fallback if the flow opens new tabs.
# Drive the chosen flow and verify every outcome.
playwright-cli -s=<session> tracing-stop
playwright-cli -s=<session> video-stop
playwright-cli -s=<session> requests --all --static
playwright-cli -s=<session> console warning --all
```

Preserve evidence of failed requests and console errors across all navigations, distinguishing expected errors from unexpected ones; note any coverage gaps.

## 4. Captions, conversion, and review

- **In-page captions (default when captions are requested):** Load `scripts/caption.js` from this skill's actual directory **once** per session (it installs via `addInitScript`, so `window.visualQaCaption` survives navigations and new tabs):

```sh
playwright-cli -s=<session> run-code --filename=<skill-dir>/scripts/caption.js
playwright-cli -s=<session> run-code "async page => { await page.evaluate(t => window.visualQaCaption(t), 'Filter applied — 12 matching rows.'); await page.waitForTimeout(2500); }"
# Move to top if the bottom would occlude a footer/toast, or pass null to clear:
playwright-cli -s=<session> run-code "async page => { await page.evaluate(t => window.visualQaCaption(t, { position: 'top' }), 'Saved successfully.'); await page.waitForTimeout(2000); }"
playwright-cli -s=<session> run-code "async page => { await page.evaluate(() => window.visualQaCaption(null)); }"
```

Keep captions visible long enough to read (~2–3s) and clear or reposition them when they would occlude important UI. Do not use in-page bubbles where DOM injection would mislead layout, accessibility, or CSP checks.
- **External/SRT captions (alternative):** Soft SRT/MP4 subtitle tracks may not render in the receiving player—never describe them as burned in. Check `ffmpeg -hide_banner -filters` for `subtitles` before attempting burned-in SRT; if unavailable, disclose the blocker or use in-page captions.
- **Convert to silent MP4:**

```sh
ffmpeg -loglevel error -y -i <run-dir>/raw.webm -c:v libx264 -pix_fmt yuv420p -an -movflags +faststart <run-dir>/qa.mp4
ffprobe -v error -show_entries stream=width,height -show_entries format=duration -of default=nw=1 <run-dir>/qa.mp4
```

- **Verify the finished video:** Extract a review contact sheet (adjust `fps`/`tile` to cover the full duration) and inspect it—or watch/read the video directly when supported—to confirm identity, every requested shot, caption readability, pointer visibility, zero occlusion/padding, and no sensitive data:

```sh
ffmpeg -loglevel error -y -i <run-dir>/qa.mp4 -vf "fps=0.5,scale=640:-1,tile=4x4" -frames:v 1 <run-dir>/review-grid.png
```

If a requested shot is missing, re-record if feasible; otherwise report the gap before sharing.

## 5. Cleanup and report

Close only `<session>` (on success or failure), remove run-created fixtures/credentials/processes, restore changed flags, and verify cleanup; report exact remnants if cleanup is unsafe or incomplete.

Report:
- Tested URL, checkout/commit, and environment
- Each requested check's outcome (`passed` / `failed` / `inconclusive`) and evidence
- Console and network findings with coverage notes
- Artifact paths (`qa.mp4`, traces, screenshots), any changed flags or fallback modes, cleanup status, and limitations

Attach evidence to a PR only when requested or authorized; check the CLI's attachment support, size limits, and permissions, and never claim a receiving player displays captions without verifying it.
