---
name: visual-qa
description: Verify and record browser-based QA evidence for a change or pull request using Playwright CLI and FFmpeg. Use when asked for a visual QA recording, subtitled walkthrough, or PR video evidence.
---

# Visual QA evidence

Exercise the real user journey and record the observed result. Derive the checks and shot list from the request and change; do not silently broaden scope. Track each requested check as passed, failed, or inconclusive, with supporting evidence.

## Prepare and isolate

- Follow project instructions for local startup, authentication, data, and browser testing. Identify the app URL, running checkout and commit; verify the instance serves the intended version and wait for the specific feature content to load; a reachable server or visible navigation alone is not readiness. Never restart or stop the user's services.
- Choose a unique run directory outside tracked files for the recording, screenshots, trace and notes. Keep evidence after cleanup. Artifacts can contain sensitive data: use demo data, avoid credentials and customer data, and review before sharing.
- Identify the intended user and permissions; verify the active identity and scope. Use real user-facing controls and independently read back persistent side effects when relevant. Record a setup and cleanup plan before creating data; use isolated fixtures, record their identifiers and any flags changed, restore prior values, and remove only what the run created. If cleanup cannot be done safely, report what remains.
- Check `playwright-cli --version`, `ffmpeg -version`, and `ffprobe -version`. Playwright may require its own browser and FFmpeg download; a system FFmpeg alone is not proof recording works. Consult `playwright-cli --help install-browser` and install missing dependencies when appropriate. Installation may remove old unused browser caches. Follow the project's browser guidance and use a separate session.
- By default use a Playwright-managed, isolated, headless Chromium context, not the user's profile or existing browser. Never attach to an existing browser, use a persistent profile, CDP endpoint, or existing authentication state unless the user explicitly requests it. For visible browser operation, use a separately launched isolated headed session when requested or necessary; disclose if headless behavior differs. Native dialogs and desktop surfaces are outside a browser-only recording.

Create a temporary CLI config in the run directory so repository defaults cannot silently attach to a browser or profile. For a headless session:

```json
{"browser":{"browserName":"chromium","isolated":true,"launchOptions":{"headless":true},"contextOptions":{"viewport":{"width":1280,"height":720},"screen":{"width":1280,"height":720}}}}
```

Launch with a unique session and the absolute config path:

```sh
playwright-cli -s=<unique-session> open <app-url> --config=<absolute-config-path>
playwright-cli -s=<unique-session> snapshot
```

Authenticate within the isolated session without recording secrets. A development sign-in or masquerade must actually apply the target user's permissions; verify this separately rather than assuming. If a human must complete authentication, request the appropriate takeover and keep the session isolated.

## Preflight and record

Run a short disposable recording before the actual QA. Start and stop recording, use `ffprobe` to confirm a nonempty video, extract a frame with FFmpeg, and inspect it for correct viewport, readable content, and absence of blank padding. Verify the intended feature and layout remain usable. If recording fails, stop/reset the recording or close only this session before retrying. A command reporting success does not prove the frame is usable.

```sh
playwright-cli -s=<unique-session> video-start <absolute-run-dir>/preflight.webm --cursor
# Perform a harmless page action and leave it visible briefly.
playwright-cli -s=<unique-session> video-stop
ffprobe -v error -show_entries stream=width,height -show_entries format=duration -of default=nw=1 <absolute-run-dir>/preflight.webm
ffmpeg -loglevel error -i <absolute-run-dir>/preflight.webm -frames:v 1 <absolute-run-dir>/preflight.png
```

Check the preflight video shows the pointer and click target for the actual interaction method; disable or adjust annotations if they obscure the UI or do not reflect the interaction. The animated pointer and target highlights are recording decorations, not application behavior. Inspect the frame. Omit `video-start --size` initially: some CLI versions pad recordings when a larger output size is supplied. If the resulting picture is too small, try another supported configuration or a separately launched headed session, and preflight again. Do not assume `resize` or output dimensions prove correct framing. Do not run a production-changing action solely for preflight.

Start tracing before the journey, then record actions and resulting states with readable pauses. Use snapshots and stable accessible selectors, not stale element references. Keep failure and unexpected states; do not claim an unverified outcome as a pass. Prefer visible user actions to internal setters or test-only endpoints. Scope negative text assertions to the actual component when other page regions may legitimately contain that text.

```sh
playwright-cli -s=<unique-session> tracing-start
playwright-cli -s=<unique-session> video-start <absolute-run-dir>/raw.webm --cursor
playwright-cli -s=<unique-session> video-show-actions --duration=1000 --point-style="width: 24px; height: 24px; border-radius: 50%; background: rgba(127, 70, 235, 0.45)" --highlight-style="outline: 3px solid #7f46eb" --title-style="display: none"
# Drive the chosen flow and verify every outcome.
playwright-cli -s=<unique-session> video-stop
playwright-cli -s=<unique-session> tracing-stop
```

Save the trace paths reported by the CLI, including associated network log and resources, to the run directory when possible. Inspect console messages and failed HTTP requests across the entire journey, including navigation and static requests; CLI request listings may only cover the current page. Preserve evidence of failed requests and distinguish expected errors from unexpected ones. If complete coverage was not captured, say so. Close only the browser session created by this run, even on failure.

## Captions and output

Keep narration optional. For silent MP4 conversion:

```sh
ffmpeg -i raw.webm -c:v libx264 -pix_fmt yuv420p -an -movflags +faststart qa.mp4
```

For requested captions, use text that accurately describes the visible action or observed result. Timed SRT or a selectable MP4 subtitle track may not be visible in the destination's player; do not describe it as burned in. Check `ffmpeg -hide_banner -filters` for the `subtitles` filter before using it. When burned-in captions are required but unavailable, disclose the blocker or use an explicitly verified alternative. Do not assume caption support from FFmpeg's presence alone.

For visible in-page captions, load the bundled helper from this skill directory into the active page, then call it from Playwright code:

```sh
playwright-cli -s=<unique-session> run-code --filename=<skill-directory>/scripts/caption.js
playwright-cli -s=<unique-session> run-code "async page => { await page.evaluate(text => window.visualQaCaption(text), 'The result is visible.'); await page.waitForTimeout(3000); }"
playwright-cli -s=<unique-session> run-code "async page => { await page.evaluate(() => window.visualQaCaption(null)); }"
```

In a longer `run-code` flow, call `page.evaluate(text => window.visualQaCaption(text), caption)` whenever the caption changes, and pass `null` to clear it. The helper installs `window.visualQaCaption` on the current page; it and the bubble disappear on navigation. Playwright CLI `run-code` cannot import local files, so split the flow into separate CLI calls and load the helper again after every navigation before calling it. Keep captions visible long enough to read. Use the actual path of this skill's `scripts/caption.js`, not a project-relative path.

The bubble is a temporary, non-interactive page modification; it is not evidence of application behavior and is not a selectable or accessible subtitle track. Assert against the underlying UI separately, inspect each screen for occlusion, and remove the bubble when it would cover important content. Do not use it where its effect on page layout, accessibility, security policy, or interaction would mislead. Verify the captions appear in the finished video.

Review the entire recording at normal speed: identity, actions, results, readability, sensitive data, and the user's shot list. Confirm the saved output has the expected duration and video stream. Distinguish a scripted replay from earlier exploration; do not attach a video that falsely implies a pass. If a requested shot is missing, record it if feasible; otherwise state the gap before sharing.

## Cleanup and report

Stop tracing and recording and close the run's browser session on success or failure. Remove only fixtures, credentials, and processes the run created, restore changed configuration, and verify cleanup; never delete the evidence or stop another person's services. If cleanup is unsafe or incomplete, list the exact remnants.

Report the tested commit and environment, each check's observed outcome, console and network findings with their coverage, artifact paths, changed flags or fallback modes, cleanup status, and limitations. Attach evidence to a PR only when requested or otherwise authorized; follow repository instructions and check the CLI's attachment support, limits, and permissions. Do not claim the receiving player displays captions without verifying it.
