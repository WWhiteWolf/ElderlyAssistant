# In flight — the day's pad

A line or two goes in as soon as something happens that the next session
would go wrong without: a decision, a change built, a fault found, or
something left open. Not the talk along the way. At the close, what still
matters moves to the handoff, the designs, and the history, and this pad is
cleared for the next sitting.

- 2026-12-26: Expo's fix for the Apple ID sign-in (expo/eas-cli issue 5193)
  is not out; the tool's newest release is 28.5.0 of 2026-12-16, and the
  issue has no answer. The key door was checked in the tool's code: a team
  key carries the whole first test clock build. Patrick was granted App Store
  Connect API access, made Team Key EAS build (GZYZTNVXBC), and its file is in
  Downloads. The recipe, with every value, is in `connect-submit.md`. The
  build is his to run; its result is not yet known.
- Found on the way: the iPhone has been registered with Expo as a test device
  since 2026-04-11, and the Expo-made submit key's file cannot be downloaded
  again.
- 2026-12-26: the first test clock build went through on the key with no
  Apple ID sign-in: Reminders Test, build 1, internal distribution, finished
  at 20:51 UTC. It is on the phone. His list: the item moved to Built &
  To Be Tested, and the sitting has its Done line, 341.
- 2026-12-26: at his word, the record was brought current without closing:
  `handoff.md` (where things stand, what is open), `master-handoff.md` (the
  Memory line), his list and its Word copy. Still owed at the close: this
  sitting's history entry, and clearing this pad.
- 2026-12-26: FAULT, found and confirmed on the phone. Save in the Test
  Clock window does set the clock: the window closes only once it is set.
  The Settings row does not show it, because the drawing speed-up (the React
  Compiler, on in `app.json`) keeps the row's words and time from the page's
  first drawing; the clock offset lives outside the page, where the speed-up
  cannot see it change. The "Back to the phone's time" row stays hidden for
  the same reason. Patrick left Settings and the app and came back, and the
  row then said "Running ahead of the phone's clock". Until a code fix and a
  new Reminders Test build, every clock test needs one more step: after
  Save, leave Settings and come back before reading the row. The fix is in
  `app/settings.tsx`; it is not yet written, and has no go.
- 2026-12-26: every Clock test was run through the app's own engine on the
  Mac, and the checked follow-along is `docs/clock-tests.md`. Five of the
  Clock lines on his list do not match the app. Clock 5: a Daily's notice
  always says "from yesterday"; a named day needs a miss older than that, as
  on a Weekly. Clock 8: with nothing chosen for If it is missed there is no
  Missed line; its row reads "1st Tue", never a date; the day after, the
  Missed line carries Done and Snooze. Clock 10: the New Year's Day notice
  names it for December 31, the day it moved to, and never for January 1.
  Clock 12: "Skipped" shows on the skipped day only. Clock 13: once its
  date is set to April 30 it is next due May 30. Snooze and Skip show on a
  row only when the reminder was saved before its time came. The New Year
  tests come first in date order, and must start by 2026-12-29 on the
  phone's own calendar. His list's Clock lines are brought in line with
  it, at his word, each naming its part, and the Word copy of the list is
  made again from it.
- 2026-12-26: A6, file A, checked through the engine: a plain Daily, so its
  notice says "from yesterday" on both mornings, and after Done on the
  second morning its Log has three lines, two Missed and the Done. Its note
  in `docs-ref/make-test-set.ts` and its two lines on his list say so now.
  The Mac checks pass, 1104 of 1104. The Word copy of his list is made
  again from the text.
