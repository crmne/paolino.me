---
layout: post
title: "SemVer Is Not Dead"
date: 2026-12-21
description: "Nokogiri is moving from SemVer to DateVer. Drop backports and ship fast majors instead, and keep the breaking-change signal Bundler and coding agents need."
tags: [Ruby, Open Source, AI, Agents, Software Development, Bundler]
sendfox_campaign_id: 3182765
---
On December 18, Mike Dalessio published ["Semantic Versioning is Dead"](https://mike.daless.io/posts/2026/12/semantic-versioning-is-dead.html) and announced that after Nokogiri v1.19, he plans to switch Nokogiri (and eventually `sqlite3`, `loofah`, and `mechanize`) to date-based versions like `v2026.12.31`. No backports, no release branches, straight from `main`, with rich changelogs and agent migration skills instead.

Before anything else: I have huge respect for Mike. He has carried foundational Ruby infrastructure for years, and I agree with almost everything that led him to write this post. Sitting on a finished, faster CSS query parser for two years because Hyrum's Law turns bug fixes into breaking changes is broken. Holding Nokogiri v1.19 on `libxml2` v2.13 instead of v2.15, leaving security fixes on the table over legacy HTML4 quirks, is broken too. Maintainers owe nobody multi-year deprecation cycles or unpaid backports. However, I disagree with the conclusion he drew from it. This is strictly a pushback on that conclusion, not on him or his work.

I'm not writing from an anti-AI camp either. I graduated with a Master's in AI and spent over ten years as a machine learning engineer and scientist. I built [RubyLLM](https://rubyllm.com), the Ruby AI framework, and [Chat with Work](https://chatwithwork.com), where AI bots handle recurring work across a team's tools while people decide what goes through. I maintain the rest of my libraries and apps with coding agents every day.

Of course, Nokogiri is not RubyLLM. Wrapping C libraries like `libxml2` with a huge CVE surface and fifteen years of Hyrum's Law baggage is a much harder job than maintaining a young pure-Ruby gem. Even accounting for that, agents changed maintenance. They didn't kill SemVer.

## SemVer Is A Communication Protocol

The category error in Mike's post is treating Semantic Versioning as a support contract.

SemVer is a communication protocol, and nothing else. Under Hyrum's Law, any change can break somebody, so version numbers were never an SLA. They are a best-effort signal of maintainer intent: whether a release tries to preserve compatibility or is known to break callers.

Nothing in SemVer stops Nokogiri from shipping `2.0` tomorrow with the new CSS parser, `3.0` next month with `libxml2` v2.15, and declaring `1.x` end-of-life the same day. You get everything Mike wants (shipping from `main`, zero backports, immediate security fixes) without deleting the breaking-change signal.

## You Already Categorized the Change

Mike says categorizing breaking changes is too expensive, yet commits to writing detailed release notes, per-commit explanations, and agent-facing migration skills like `rails-forensics-CVE-2026-66066`.

If you know enough about a change to write an agent migration skill for it, you have already done the categorization. Refusing to bump the major version saves zero maintainer effort. It throws away the single cheap, machine-readable bit that tells Bundler, CI, and coding agents *when* to spin up an upgrade agent versus when a routine patch can auto-bump.

On RubyLLM, users pinning `~> 2.2` expect patch releases like `2.2.2` or `2.2.3` to land cleanly without auditing every diff. When [2.0](/rubyllm-2-0/) renamed methods (`desc` to `description`, `param` to `parameter`) and changed Rails table ownership, the major bump was the stop sign: read the upgrade guide and point your agent here. Without that bit, every release looks identical to your tooling.

## Agents Don't Catch Silent Regressions

Coding agents are great at mechanical API renames and CVE forensics. Point an agent at a `NoMethodError` and a migration guide, and it will update fifty call sites in a minute.

Silent behavioral regressions are where that breaks down, and Mike's own examples (a CSS parser rewrite and `libxml2` HTML4 parsing changes) are exactly that kind of change. Most Rails apps do not have tests asserting how malformed legacy HTML4 gets parsed. An agent bumps Nokogiri, sees green tests, and opens a PR. The regression shows up in production.

Under DateVer, a one-line bug fix looks identical to a `libxml2` behavior change. Every downstream team either takes blind breakage risk on every bump or pays the agent and review tax on every single release. Shifting that verification onto thousands of apps doesn't eliminate complexity. It multiplies it.

## Libraries Aren't Apps

Date-based or rolling releases work fine for standalone apps like [Spotifast](https://spotifast.rocks) or [ZapFast](https://zapfast.rocks), where nobody puts your release in a gemspec. Users just want the latest build.

Foundational gems like Nokogiri sit at the bottom of the dependency graph. Most Rails apps don't depend on `nokogiri` directly; they inherit it through Rails, ActionText, Capybara, and Loofah. Those intermediate gems rely on constraints like `~> 1.16` or `< 2` to declare compatibility.

Without major version boundaries, gem authors have two bad choices: drop upper bounds (letting breaking changes slip silently inside gems the app team didn't write) or pin date ranges (creating Bundler resolution deadlocks whenever two gems disagree on compatible dates).

## Fast Majors, Zero Backports

AI doesn't kill SemVer. It kills the fear of incrementing the major version.

If agents make real upgrades cheaper, `2.0` stops being a once-a-decade ceremony. Ship Nokogiri `2.0`, `3.0`, and `4.0` in a single year. Commit straight to `main`, drop backport branches, attach the migration notes and agent skills Mike already wants to write, and bump the major.

Yes, shipping `2.0` and `3.0` quickly has a cost: when intermediate gems pin `< 2`, apps wait for those gems to loosen their upper bounds before getting the new major and its security fixes. That lag is part of why Nokogiri stayed on `1.x` for so long. Even so, bypassing upper bounds with DateVer doesn't make ActionText or Capybara compatible with a parser rewrite. It just moves verification from a handful of upstream gem maintainers (who can run their test suites once, with agents helping, and bump `< 2` to `< 3`) onto thousands of downstream apps discovering silent breakage in production.

Maintainers keep their velocity and their sanity. Users still have to upgrade for security fixes. And Bundler, intermediate gems, and coding agents keep the one bit that separates a safe patch from a real migration.

Drop the backports. SemVer is not dead.
