---
name: visual-qa
description: Record and subtitle browser-based QA evidence for a change or pull request using Playwright CLI and FFmpeg. Use when asked for a visual QA recording, subtitled walkthrough, or PR video evidence.
---

# Visual QA evidence

Record the real user journey, its observed outcomes, and concise captions. Derive the checks from the request and change. This skill does not expand verification scope.

## Prepare

- Follow project instructions for local startup, browser testing, authentication, and data. Use an already running app when available; verify its URL, readiness, and that it serves the intended checkout. Do not restart or stop a service owned by the user.
- Check `playwright-cli --version` and `ffmpeg -version`. Confirm a usable browser and authentication. Use a separate named Playwright session and demo or seeded data; browser sessions may not share the user's login. Avoid recording secrets or customer data.
- Choose a short flow and state each expected outcome. Use real user-facing controls and verify the resulting state; independently confirm persistent side effects when relevant. Do not turn an untested or failed check into a passing caption.
- Store the video, subtitle file, and any trace or screenshots in a dedicated ignored or temporary run directory. Keep artifacts after cleanup. Do not commit recordings or credentials unless requested.

## Record

Use a unique session name and replace the URL and paths with the actual values. Capture element references with `snapshot` and interact with the current page, preferring accessible names and stable selectors. Recording is browser-only; report if native dialogs or another surface were not captured.

```sh
playwright-cli -s=visual-qa open http://localhost:3000 --headed
playwright-cli -s=visual-qa snapshot
playwright-cli -s=visual-qa video-start /absolute/path/to/run/raw.webm --size=1280x720 --cursor
playwright-cli -s=visual-qa video-show-actions
# Drive the chosen flow and verify each outcome.
playwright-cli -s=visual-qa video-stop
playwright-cli -s=visual-qa close
```

Check `playwright-cli --help <command>` for the installed version. Start the recording after sensitive authentication; keep it running through actions and resulting states. When useful, start and stop a Playwright trace for debugging. Close only the session created for this run, including after failures. Leave the user's application running.

## Caption and render

Review the recorded timeline and create a UTF-8 SRT with actual video-relative times and concise descriptions of observed results. Do not infer timing from command wall-clock time without checking it against the recording. Keep captions visible long enough to read, with no overlap; retain the SRT as a separate artifact.

Check for the `subtitles` filter with `ffmpeg -hide_banner -filters | grep subtitles`. If present, run from the run directory with a simple SRT filename:

```sh
ffmpeg -i raw.webm -vf "subtitles=steps.srt" -c:v libx264 -pix_fmt yuv420p -an -movflags +faststart qa.mp4
```

The command creates a silent video; add narration only when requested. If the filter is unavailable, make an MP4 with selectable subtitles instead and disclose that captions may need to be enabled in the player:

```sh
ffmpeg -i raw.webm -i steps.srt -map 0:v:0 -map 1:0 -c:v libx264 -pix_fmt yuv420p -c:s mov_text -an -movflags +faststart qa.mp4
```

If a burned-in video is required and the filter is unavailable, report the missing capability rather than claiming soft subtitles are burned in. Verify the output plays, the captions match the recorded action and outcome, and the video contains no sensitive data. Check the entire result before sharing.

## Report and attach

Report the tested URL or environment, commit when applicable, checks and observed pass/fail/inconclusive outcomes, artifact paths, and any limitations. A scripted replay is evidence of that replay; distinguish it from prior exploratory checks. Attach the video to a PR only when requested or otherwise authorized, following repository instructions. Check `gh pr edit --help` or `gh pr comment --help` for `--attach` support, size limits, and permissions. Clean up only data and sessions created by the run, keeping evidence intact.
