# Explainer Video (`doorlessai/explainer-video`) — Agent Guide

Welcome! This repository is an open-source (MIT) pure-code motion graphics & YouTube explainer video studio for AI coding agents (**Google Antigravity**, **Claude Code**, **OpenAI Codex**, **Cursor**, and **Gemini CLI**).

## Key Entry Points
- **Main Skill Workflow**: [`skills/explainer-video/SKILL.md`](skills/explainer-video/SKILL.md)
- **Director & Retention Playbook**: [`skills/explainer-video/references/director-playbook.md`](skills/explainer-video/references/director-playbook.md)
- **Engine & CLI Architecture**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **100+ YouTube 3D & Animation Styles and Developer Launches** (132 templates): [`styles/INDEX.md`](styles/INDEX.md)
- **Antigravity Interactive Studio MCP Server**: [`core/mcp/server.mjs`](core/mcp/server.mjs)

## Editorial direction for new videos

For this channel, make short videos for Facebook and YouTube. Prioritize the vertical cut for Facebook Reels and YouTube Shorts and preserve the native horizontal YouTube composition. Unless the user requests a specific duration, let the story determine the running time. Treat demo lengths and previous episodes as examples.

Open with an intriguing, truthful question or an unexpected visual. Give the viewer time to follow each reveal, especially a cutaway, a label or a change of scale. Time the pictures to natural speech, leave room for a meaningful reaction, and cut repetition. Review the complete edit with sound and check that the story still reads when muted. See [the production notes](projects/README.md) for scene timing.

## Golden Guardrails
1. **Deterministic Frame Function**: Scene visuals must depend strictly on `t` (seconds). Never use `Math.random()` or wall-clock `Date.now()`.
2. **Dual-Aspect Native**: Every scene must adapt cleanly to `16:9` (`1920×1080`) and `9:16` (`1080×1920`) using `st.isPortrait` and `st.safe`.
3. **Mandatory QA**: Always run `node core/render/readcheck.mjs <style-or-html> --aspect both` and `npm test` after modifying core runtime or style demos.
