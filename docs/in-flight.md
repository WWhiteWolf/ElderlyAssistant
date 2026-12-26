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
- 2026-12-26: FAULT, first look at Reminders Test build 1 on the phone. The
  first opening went as designed through the Test Clock row. In the clock
  window, the day moved to Dec 27 and Save was tapped: the window's clock
  was not set. After Save the row still read "The phone's own time" and
  "Sat, Dec 26, 2026 at 3:42 PM" while the phone's own clock read 3:53; no
  "Running ahead" words, no Back to the phone's time row, and no message
  was seen. Two screenshots were sent at 3:53. The Clock tests stopped there.
  To look at on the Mac: the Save path in `app/settings.tsx` (saveClock,
  setTestClock) and why the Settings row did not redraw.
