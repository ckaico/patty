---
name: build-around
description: Charts someone else's patent against the code that is open, claim element by claim element, and lists which changes would take an element out. Use when the user names a patent number and asks whether their code does what it claims, or how to design around it.
argument-hint: "<patent number, e.g. US10013501B2>"
---

# Build around a patent

Patents: $ARGUMENTS

1. If no publication number was given, ask for one. Nothing else needs asking first.
2. Call `patty_start` with the absolute repo path and kind `clearance`. Follow the method it
   returns; it wins over anything here that differs.
3. Report claim by claim: which elements the code has, with `file:line`, which it does not and why,
   the options for taking a whole element out, and what was not checked.

Never say the code is clear, safe or non-infringing. This is a literal reading of the claims, not a
freedom-to-operate opinion and not legal advice.
