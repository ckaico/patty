# Patty

Say "patent this repo" to Claude Code. Patty finds the mechanisms in your code, compares each with the closest prior art it can find, says whether each looks worth protecting, and drafts a US provisional patent application for you to file yourself. It can also chart someone else's patent against your code, and check a product name before a trademark application.

Skills: `/patty:patent-this-repo`, `/patty:build-around`, `/patty:trademark-check`.

## What it runs and sends

One local MCP server, `dist/patty.js`, on Node 20 or later. It has no telemetry and sends no source code. Searches send the text of each query, which describes a mechanism in your code, to Google Patents, arXiv and GitHub, and to any patent service you connect with your own key. A trademark check sends the name to GleanMark, domain registries, package registries, GitHub and Wikipedia. `patty_start` asks each git remote's host, anonymously, whether the repo is public. `PATTY_OFFLINE=1` turns every request off. The full list is in the [main README](https://github.com/ckaico/patty#network-use).

It writes a `patty-packet/` folder in your repo and adds that folder to `.gitignore`.

Patty never signs, submits or pays, and never says an invention is patentable. It is not a law firm and this is not legal advice.

`dist/patty.js` is built from the TypeScript in the main repository's `src/` with `bun run build`; the licences of the packages inside it are in `dist/THIRD_PARTY_LICENSES.md`.
