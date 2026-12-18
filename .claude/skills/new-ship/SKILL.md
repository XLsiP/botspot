---
name: new-ship
description: Turn a rough feature idea into a ship spec by interviewing Alex, then writing docs/ships/NNN-name.md. Use when Alex describes something to build that has no spec yet.
disable-model-invocation: true
---

# New ship

Idea: $ARGUMENTS

1. Read CLAUDE.md, docs/decisions.md, docs/ships/TEMPLATE.md and the most recent 3 specs so
   numbering and style match.
2. Interview Alex with AskUserQuestion, at most 4 questions, only about things that change what
   gets built: scope edges, what a developer sees in the report, what "done" looks like, anything
   that needs a product decision. Skip questions the docs already answer.
3. If the idea is bigger than one session, delegate to the **planner** agent for a split into
   several ships and confirm it with Alex before writing.
4. Delegate to the **spec-writer** agent with the idea and Alex's answers.
5. Show Alex the spec summary and the command to build it: `/run-ship NNN`
