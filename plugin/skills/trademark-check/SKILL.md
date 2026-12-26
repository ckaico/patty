---
name: trademark-check
description: Knockout check on a product name before a US trademark application. Looks up the exact name in the USPTO register, domains, package registries, GitHub and Wikipedia, and prepares the application fields. Use when the user asks whether a name is taken or wants to trademark a name.
argument-hint: "<name> for <goods or services>"
---

# Trademark check

Name and goods: $ARGUMENTS

1. Get the name and a plain description of what it is used for. Ask only for what is missing.
2. Call `patty_start` with the absolute project path and kind `trademark`, then `patty_tm_check`.
3. Report exact matches first, then what the check cannot see: sound-alikes, similar marks and logos.

Never say a name is clear or available to register. The user runs the USPTO's own search, then
signs, submits and pays in their own account. Not legal advice.
