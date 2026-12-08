# Session hand-off — Daily Reminders (iPhone)

This file is for the next sitting. It says what was done and what
still needs to be done. It is not the whole history. History lives
in `handoff-history.md` and is opened when something needs tracing.
Design lives in `docs/designed-implementation.md`. Standing rulings
here are common work that still governs, not specific tasks that
are already done.

**A decision is written the moment it is made, in that turn — not
saved up for the end of a session.** A ruling needed every session goes
here; one needed only when its subject comes up goes in
`docs/rulings.md`. Design goes to the designed implementation. The sitting
goes to history at close. That rule and the conditions around it are
`CLAUDE.md` rule 4, and `docs/check-docs.py` reports the three that
can be machine-checked. A failing condition is put in front of Patrick,
who decides. It is not a claim that the files were refreshed.

## Where things stand

**Daily Reminders** is the store name, the purchase name, and the name in
the app. The id stays `com.molliedog.ElderlyAssistant`. Version 1.1.0,
build 128, is on the App Store; Patrick released it on 2026-12-05.
Version 1.2.0, build 129, is on his iPhone from TestFlight and stays off
the App Store. The App Store pages, pictures and build history are in
`docs/connect-submit.md`.

**Expo has a deadline.** Build 128 was built with the iOS 26 tools, on
Expo's 54 set. The project moved to Expo's 55 set at 173-new, and
Patrick committed it. From April
2027 an upload has to be built with the iOS 27 tools, so the move to Expo's
58 set must be done before the first upload from then on. Do not switch
only the JSON: on an older set that app would build and then not open on
iOS 27. Build 128 does not have to be replaced for it.

**The Small Business Program** was submitted on 2026-10-17 and waits on
Apple. Wait for Apple's email; do not send it again. The price stays
$9.99.

## Standing rulings

These are the rulings needed every session. The rest are in
`docs/rulings.md`, by subject.

- **Each closed-app notice has its own thread name.** This Expo does
  not yet hand that name to the phone. Do not poke the notification
  library to make it work early.
- **He makes the iPhone builds.** Android builds are started from the
  sitting. He does not start them (Patrick, #130-new).
- **Each Expo step is installed fresh, with every npm check on** (Patrick,
  173-new). Delete `node_modules` and `package-lock.json`, then install.
  Installing over the old set stopped on a false conflict that a clean
  install does not have. Do not turn the checks off with
  `legacy-peer-deps` or `--force`.
- **Builds cost Patrick** (#156-new). Several pieces go on the phone in one
  build, when he chooses; the Mac checks carry the testing in between.

## What is open in front of it

**The order is decided (Patrick, 174-new).** One at a time.

1. **The Options redesign, holidays included.** Designed at 174-new; the
   whole design is in `docs/options.md`, nothing is open in it, and
   nothing is built. Patrick does not want builds spent on it: it is
   built and checked on the Mac and goes on the phone with a later Expo
   step.

   **The next session starts with the state lookup**, its own heavy
   piece. Search each US state's holidays that are not federal, from
   official state sources where they can be found. Put the results in a
   new `docs/holidays.md`: each state with its own holidays, each tagged
   fixed (a set date or set weekday), formula (moves each year but can be
   worked out), or table (follows the moon; dates stored year by year).
   Move the customary and religious candidate lists from `options.md`
   into it, and leave `options.md` pointing to it. Add its line to
   `docs/index.md`. Federal holidays are never repeated in a state's
   list; a holiday every state shares stays in the common list. After
   the lookup, a build sheet for the redesign.
2. Expo goes up one version at a time, 55, 56, 57, 58, in a session of
   its own. Expo matches the Xcode to each. He tries each one on his
   phone before the next. 55 is in and tried on his phone (173-new):
   the text size and the pop-ups are right. 56 is next.

**Also next:** a flexible Weekly's Edit page shows the weekday it was
first set to, not the one it now comes on. The reminder itself comes on
the right day.

**Not yet read in the code:** the details view in Scheduled Reminders,
which the redesign gives a quick list of a reminder's chosen options; and
what the app does with a February 29 birthday, a Birthdays question.

The other noted items, and the tester's join link, are on
`docs/pending.txt`.

## Facts worth carrying

**The hour fix leaves a tail.** Any time set by spinning through noon or
midnight before #27-new is stored in the wrong half of the day and needs
re-setting.

**`elyfont-home/index.html` in THIS project is the SOURCE of the live
elyfont.com home page.** If it is ever edited, the live copy must be
re-uploaded to the public `WWhiteWolf/mystery-tracker` repo — upload
replaces; never rename anything to or from `index.html` there (see
`MysteryTracker/docs/DEPLOY.md`).
