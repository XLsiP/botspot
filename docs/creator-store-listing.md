# Creator Store listing (draft)

Placeholders in CAPITALS: `SITE-ADDRESS`, `CONTACT-EMAIL`. Don't publish until both are filled in, and the
plugin's own site address is no longer `localhost`.

## Name
BotSpot: bots that playtest your game

## Description
Find out where new players get stuck, before they do.

Click Run bots and a bot plays the first few minutes of your game like a brand-new player, three different ways:
- Goal seeker: heads for whatever looks important
- Explorer: wanders and tries things in a random order
- Impatient: gives up fast when nothing new happens

Then you get a plain-English report in the Output window:
- Places nobody reached
- Where bots died, got stuck or gave up
- Things that are hard to find
- Script errors a player would trigger
- Buttons that are off screen or too small to tap

How to use it
1. Open your game in Studio and save it.
2. Plugins tab > Run bots. If Studio asks to let BotSpot change scripts, allow it. That's how the bots get in.
3. Wait a few minutes, then read the report in Window > Output.

Good to know
- Runs only inside Studio, never on live servers.
- The bots are removed after every run. Reports stay in ServerStorage > PlaytesterReports, and you can delete them.
- Nothing is sent anywhere unless you click Upload report. That's optional and needs a free account at SITE-ADDRESS.
- Bots can't press on-screen buttons yet, so they check button size and position instead.
- Early version: bots can miss problems, so a clean report doesn't mean a perfect game.

Questions or bugs: CONTACT-EMAIL
Not made by or affiliated with Roblox.

## Pictures
Up to 5 pictures and 1 video. Best taken from a real run on Alex's Mac: the toolbar buttons, a report in Output,
and the same report on the site. The logo is `brand/botspot-mark-red.svg` in the project files.

## Settings
- Price: Free (no seller account needed)
- Distribute on Creator Store: on

## Publishing it
1. Verify the Roblox account with an age check or government ID (a phone number isn't enough).
2. Publish the plugin from Studio to your own account first.
3. Creator Hub > Development Items > the plugin > Configure: paste the name and description, add the pictures.
4. Under Distribution, turn on **Distribute on Creator Store**, then **Save Changes**. It's public moments later.

Source: https://create.roblox.com/docs/production/creator-store
