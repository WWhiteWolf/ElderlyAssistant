# In flight — the day's pad

A line or two goes in as soon as something happens that the next session
would go wrong without: a decision, a change built, a fault found, or
something left open. Not the talk along the way. At the close, what still
matters moves to the handoff, the designs, and the history, and this pad is
cleared for the next sitting.

## #154-new

- The #153-new alert loop is committed (Patrick).
- Decided (Patrick): one source translating goes on the phone together
  with the alert loop, once it is built. Written in the handoff and
  `pending.txt`.
- Built: one source translates. Not committed, not on the phone. The
  translator hands over `doneOnDailyBit`, `timeSetAtStamp` and
  `savedDate` (new on the shape; the Done tick is `isDoneBit`, the Done
  time `doneAtStamp`). It no longer reads the time: the weekly spent-cycle
  step is gone, and a Birthday's saved year seeds the calendar code, which
  now skips ahead from a year long gone (`nextByMonthDay` in
  `leadmoments.ts`). The tree takes only the translated reminder; each way
  in translates once with the new `translateReminderItem`. `isDateOf` moved
  to `shown-on-date.ts` for its wording caller. TypeScript clean, 499 Mac
  checks (496 before, three new Birthday checks).
- Found by reading, not by running: the old code lost a missed Birthday
  whose saved year had gone by, when its time was noon or earlier. The new
  check for a saved year gone by covers it.
