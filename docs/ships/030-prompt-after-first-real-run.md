# Ship 030: Fix what the first real setup tripped on

Status: in review

## Goal
Someone who pastes the setup prompt gets to a report without the three snags from the first real run (Dec 27, on a Mac:
it worked, with an AI doing every click).

## Done means
- An AI that can use the computer's screen offers to do the clicking, after one yes to its plan.
- The prompt says to open the game from inside Studio. Opening the file from a command stopped at the start page.
- The prompt, the guide and the help say to double-click the Plugins tab when its bar is collapsed.
- The prompt no longer says a new key always replaces an old one: Studio seems to keep settings per plugin file name.

## Rules
- The AI still shows its plan and waits first, never closes unsaved work, and allows only BotSpot's two Studio prompts.

## Out of scope
The plugin itself, and turning "HollowSuns" into "Hollow Suns" (it comes from the file name and can be edited).

## Playtest checks
- [ ] A new prompt pasted into an AI app that can't click: it asks for one thing at a time
