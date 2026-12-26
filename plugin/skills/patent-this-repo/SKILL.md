---
name: patent-this-repo
description: Prepares a US provisional patent packet from the software repository that is open, for the owner to file themselves. Use when the user says "patent this repo", "patent this", asks what in their code is worth protecting, or wants a provisional patent application drafted from code. Needs Patty's own tools (patty_start and the rest), which this plugin installs.
argument-hint: "[repo path]"
---

# Patent this repo

Repository: $ARGUMENTS (when empty, the current project folder).

1. Call `patty_start` with the absolute repo path and kind `provisional`. It returns the full
   drafting method, the file formats and a map of the repo. Follow that method. It wins over
   anything here that differs.
2. If the user only wants to know what is worth protecting, do the method up to and including
   `PRIOR_ART_CHART.md`, report each mechanism, and ask whether to draft the application.
3. Otherwise go on to the specification, figures, `patty_check` until it passes, then `patty_build`.

Before the first search, tell the user in one line that search queries describing their mechanisms
go to Google Patents (or the patent service they connected), arXiv and GitHub, that Patty sends no
code to them, and that `PATTY_OFFLINE=1` turns the searches off.

If patent search comes back unavailable, call `patty_sources` with `test: true`, say plainly that
the patent comparison did not run, and carry on. Never fill the gap from memory.

End with a short report, strongest mechanism first:
- the mechanism in one sentence, with its `file:line`;
- the closest reference found and what it lacks, or that it was knocked out;
- what you could not verify;
- what is left for the user: read the packet, then sign, submit and pay in their own USPTO account.

Never say anything is novel, patentable or protected. Never sign, submit or pay. Never ask for a
key in chat. Patty prepares documents for the user to file; it is not a law firm and this is not
legal advice.
