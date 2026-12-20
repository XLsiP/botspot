# Landing page design plan

Written before the code, per `.claude/skills/frontend-design/SKILL.md`. Change this file first when
the look changes, so the next pass knows what was tried.

## Subject, audience, job
- Subject: bots that play a Roblox game in Studio like a brand-new player and report where they get stuck.
- Audience: solo devs and tiny studios, many of them young and new to Roblox, some "vibe coding"
  with AI. They know Studio's Output window and the Plugins tab, not QA jargon.
- Job: understand it in ten seconds, trust it (it runs only on their own place), download it.

## The one memorable thing
A top-down map of the practice game next to the real Output text the plugin prints for it. Hover
or tap a report line and its spot lights up on the map (the lava, the chest, the shop's back door).
Everything else on the page stays quiet.

## Color (from a Roblox place, not from a SaaS kit)
| Name     | Hex     | Use |
| ---      | ---     | --- |
| Sky      | #CDE7F7 | hero background, the default Roblox sky |
| Ink      | #15243B | text, Output window background |
| Grass    | #5E9E57 | map ground |
| Lava     | #F2552C | findings only: deaths, errors, problems. Never decoration |
| Path     | #2A5FE8 | bot paths, links, the download button |
| Paper    | #FBFCFD | page background below the hero |

## Type
- Bricolage Grotesque (variable, optical sizes) for everything: chunky and a bit toy-like at display
  sizes, plain at body sizes. One family on purpose.
- JetBrains Mono only inside the Output window, because that text is literally console output.
- Scale (1.25): 15 / 18 / 22 / 28 / 35 / 44 / 56 px. Body 18 px, line-height 1.55, max 68ch.

## Layout
Left aligned throughout.
```
[ wordmark                           GitHub  Download ]
[ headline (2 lines)          |  map  |  Output text  ]
[ sub + Download + note       |       |               ]
-------------------------------------------------------
[ What the bots check: 5 rows, each "finding -> the Output line" ]
[ Three personas: plain sentences, side by side on desktop ]
[ Install: 4 real steps, numbered because they are a sequence ]
[ Rules we keep: short list ]
[ footer ]
```

## Principles
- Every report line on the page is copied from what `Summary.luau` prints for the practice game.
- No stats, logos or quotes we don't have. No eyebrow labels, no all-caps, no card grid with shadows.
- Motion only answers the visitor (hovering a report line). Off under prefers-reduced-motion.
- Corners: map and Output window 14 px (Roblox UI feel); buttons 10 px; nothing else is rounded.

## Reviewed against the default
First draft was a dark hero with one bright accent and a card grid of features. That is the generic
default (trait 2 and 4 in the skill), so it became the sky hero plus the live map and plain rows.
