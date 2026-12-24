---
layout: home

hero:
  name: oc
  text: Plan first. Build second. Ship when you say so.
  tagline: A ready-made OpenCode setup with planning, review, and delivery workflows that keep you in control of every change.
  image:
    src: /logo.svg
    alt: oc
  actions:
    - theme: brand
      text: Get started
      link: /introduction/why-oc
    - theme: alt
      text: Install
      link: /introduction/install
    - theme: alt
      text: View on GitHub
      link: https://github.com/devharshthakur/opencode

features:
  - icon: 🧭
    title: Plans you can read and approve
    details: Ask for a change and get a numbered plan first. Nothing in your project changes until you reply with approve.
  - icon: 🔍
    title: Evidence, not guesses
    details: Bugs are reproduced in a throwaway copy of your code before anything is fixed, so your working tree stays clean.
  - icon: 🚦
    title: Every risky step has its own gate
    details: Building, committing, pushing, and opening pull requests are separate decisions. Approving one never approves the next.
  - icon: ✂️
    title: Plain answers, small changes
    details: Replies use plain language and lead with the answer. Changes stay minimal, which keeps diffs easy to review.
---

## A task in three messages

```text
You  /plan Add a dark mode toggle to the settings page
oc   Asks one question about where the preference is stored, then shows plan r1:
     T1 add the toggle, T2 persist the choice, T3 update the theme, plus checks.
     Gate: plan r1

You  approve r1
oc   Builds T1–T3 in your current checkout, runs the checks, and reports the
     result. The changes stay local and uncommitted.

You  /commit
oc   Proposes a commit series as a table and waits for approve c1.
```

Ready to try it? [Install oc](/introduction/install) and then follow
[Your first task](/introduction/first-task).
