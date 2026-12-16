# Where the problems behind the Mac fixes came from

Written for Patrick, 2026-12-16. It answers one question: for each problem that a fix waiting on the Mac addresses, was it already there before the fixing started, or was it brought in recently?

## How it was checked

- **The line drawn.** Build 128, the version on the App Store, was made from the code as it stood at 145-new, on December 4. ("The snooze work that followed is not in build 128," as the handoff said that night.) Everything after that is recent work, and it falls into three stretches:
  - December 5 to 8: the decision tree, the engine rebuilt (147-new to 172-new).
  - December 8 to 10: Expo 55 to 57, Siri taken out, and Options (173-new to 190-new).
  - December 10 to 13: the code analysis and its fixes (191-new to 227-new).
- **Reading the history.** For each problem, the code was read as it stood just before its fix and as it stood in build 128. Then the history was followed back to the session that brought the faulty lines in.
- **Running the old code.** For Done on the dated kinds, copies of the engine at ten points in the history were put in a scratch folder and run through the same check the fix itself uses: each dated kind, started on every day of a year, with none, one or two left undone, marked Done three times running. How to make the run again is at the end.
- **Nothing in the project was changed.** Git was only read.

## The short answer

Most of the problems behind the Mac fixes were old. They were already in build 128 on the App Store, and several date back to August and September.

A second group came in with the engine rebuild of December 5 to 7. That was recent work, but it came before the fixing started.

Three things were brought in by the fixing itself, all on December 13. One of them is on your phone now.

## Brought in by the fixing itself

**1. Done ignored on a Monthly set by weekday.** On "2nd Thursday", "last Monday" or "Wednesday after the 6th", Done could leave the day not done, and the next morning it was called missed.
- Brought in by 221-new, "Fix two Done faults", on December 13. Its change to how the tick decides which day a Done covered caused it.
- Shown by running. The old code was never called missed on any of these, at 166-new, 170-new, 190-new, 214-new or 220-new. At 221-new, 657 of 1,098 runs on "2nd Thursday" were called missed, 52 on "last Monday" and 691 on "Wednesday after the 6th". The same counts hold at 222-new and 225-new.
- **It is on your phone in build 141,** which carries 221-new and 222-new.
- Found and fixed on the Mac at 226-new. The current code has none.

**2. The "Coming up" warning taken away in two places.** This happened in the second sitting of 227-new. It's the one you didn't like. It isn't on your phone. At your decision it is put back in both places, on the Mac.

**3. OK doing nothing when two early reminders come at the same moment.** According to the notes, the second sitting of 227-new caused this and mended it before it ended. The history can't confirm it, because both happened between two commits.

## Came in with the engine rebuild, December 5 to 7

**No tick after Done on a dated kind.** On a Monthly, Quarterly, Yearly or Birthday, with an earlier one left undone, Done showed no tick. On the weekday Monthlies the tick failed even with nothing left undone.
- Not in build 128. There, Done set a saved tick that always showed. Run on build 128's own code, no dated kind was called missed after Done.
- Came in when the rebuilt engine began working the tick out for itself (from 156-new on December 6, with how Done marks its time at 166-new on December 7).
- Shown by running. It fails 244 of 1,098 runs on every dated kind, and about 850 on the weekday Monthlies, at every point from 166-new through 225-new. It is on your phone in build 141. Fixed on the Mac at 226-new.

**An OK on an older early reminder undoing a newer one's OK, and an OK from before a time change counting for the new time** (part of finding 126). The saved OK and the "Coming up" line both first appeared at 169-new, December 7. Build 128's OK changed nothing.

**"Coming up" showing for an early reminder that a Settings change had silenced** (finding 127). This came with the "Coming up" line itself, at 169-new.

**A tap translating its reminder twice** (finding 22). This isn't a fault you would see. Part of it came with build 128's own snooze code, and part with the rebuild at 167-new.

## Came in with the Options work, December 8 and 9

**Two pages showing an empty list when the reminders couldn't be read** (part of finding 100):
- Scheduled Reminders began reading the list this way at 181-new.
- The Holiday Dates page was new with Options, at 189-new.

**Restore and the typed holiday dates** (part of finding 97). Reading back the typed holiday dates was added to Restore at 179-new. The order fault it sits in is old; see below.

## Old: already in build 128 on the App Store

**Restore from a backup** (findings 96, 97, 98 and 113). These were all in build 128, from late August and early September:
- Replace stopped when the list on the phone was damaged.
- Alerts were set before the backup's reminder times were in.
- An older backup brought back its own day, so every day since was called missed.
- Merge's rule could never run.
- It was all written inside the page.

**The Siri comment** (finding 54). It was true in build 128, while Siri existed. It went stale when Siri was taken out at 184-new, December 9.

**A save that fails says nothing** (findings 99 and 62). In build 128, Save on Edit and the list pages had no failure message, and the saved look was read by two copies of the same code.

**Pages showing an empty list when the reminders couldn't be read** (findings 100 and 102). Edit and Calendar used the reader that hid a failure in build 128 (the reader dates from September 6). Calendar didn't read again when the app came back.

**Small copies** (findings 109 and 111). Which page a kind has, and noon written nine times on Edit, were both in build 128.

**A Monthly that is never marked Done going silent after four years** (finding 123). The 48-step limit came in on August 28 and was in build 128.

**Un-check** (findings 80 and 125). In build 128, Un-check was written in the page, and Done threw away a waiting snooze that Un-check couldn't bring back.

**A new reminder called missed for a time before it was made** (finding 122). Build 128 called any reminder with a time missed if it wasn't done that day, whenever it was made.

**Skip, Snooze or Delay on an older alert acting on the newer one** (the rest of finding 126). Build 128's alert buttons acted on the reminder's current time, whichever alert was tapped.

**The "can be marked done" setting** (finding 28). It dates from August 26 and was never a fault.

## What was not checked

- **The phone.** Nothing here was seen on a phone.
- **Build 128's exact code.** Build 128 was taken as the code at 145-new, the nearest commit. A change made between that commit and the build would not show here.
- **Where the old code was run.** Running covered Done on the dated kinds only. Everything else was settled by reading the code at each point in the history.
- **Before 221-new.** In versions before 221-new, Done's few steps live in a file that also talks to the phone's storage. They were copied out word for word to run them; the text is the same at 166-new, 170-new, 190-new, 214-new and 220-new.
- **What wasn't traced:**
  - the fixes already on your phone in build 141 (221-new and 222-new's own work)
  - the 66 findings still open
  - whether the other fixes of December 10 to 13 brought in anything not yet found

## Making the run again

The copies of the engine are made from git without touching the project. Each goes in a folder of its own outside it:

```
git archive <commit> scheduler modules constants | tar -x -C <folder>
```

The points run, by commit: 08ab7ad (166-new), 621eea2 (170-new), f1e3b43 (190-new), 75986ba (214-new), af8fb5a (220-new), 8bf113c (221-new), 302ed7e (222-new, build 141), 8c04a50 (225-new), c49604c (227-new); and af65fd0 (145-new, build 128), which needs its own script, since Done there set a saved tick.

Each is run with `node --experimental-strip-types --no-warnings done-run.ts <folder>`. The script:

```ts
// Runs the dated-Done check (from 226-new's proof) against an older copy of the engine.
// Usage: node --experimental-strip-types done-run.ts <tree folder>
// For each dated kind, made on each day of 2027, with none, one or two of its times
// left undone, Done is tapped five minutes after the time that came, three rounds.
// Counted: the tick does not show; the day is called missed; the next one is lost.

const tree = process.argv[2];
const realNow = Date.now;
let fakeNow = realNow();
Date.now = () => fakeNow;

const sod = await import(`${tree}/scheduler/shown-on-date.ts`);
const lm = await import(`${tree}/scheduler/leadmoments.ts`);
const mc = await import(`${tree}/scheduler/miss-candidates.ts`);
const tr = await import(`${tree}/scheduler/translators/translate.ts`);
let taps: any = null;
try { taps = await import(`${tree}/modules/taps.ts`); } catch { taps = null; }
const adv = await import(`${tree}/modules/advance-dated-item.ts`);
let sameDay: (a: number, b: number) => boolean;
try { sameDay = (await import(`${tree}/constants/dates.ts`)).sameCalendarDay; } catch { sameDay = lm.sameCalendarDay; }
if (!sameDay) sameDay = lm.sameCalendarDay;

// Before 221-new, Done's pure step lived inside modules/reminder-items.ts, which
// also touches storage; it is the same text at 170, 190, 214 and 220, copied here.
function doneOld(one: any, marks: number | null, now: number): any {
    const doneTakes = (() => {
        if (marks === null) return true;
        if (tr.doneActionCodeOf(one.kind) !== 'thisCycle') return true;
        if (!sod.fireIsLive(one, marks, now)) return false;
        const saved = one.completed ? one.doneFor ?? one.doneAt : undefined;
        return saved === undefined || saved <= marks || sameDay(saved, marks);
    })();
    const missTakenBack = marks === null ? one : sod.withoutMissedDays(one, [marks]);
    if (!doneTakes) return missTakenBack;
    let after: any;
    if (tr.doneActionCodeOf(missTakenBack.kind) === 'advanceDate') {
        const o = missTakenBack;
        const prior = typeof o.year === 'number' && typeof o.month === 'number' && typeof o.day === 'number'
            ? { priorYear: o.year, priorMonth: o.month, priorDay: o.day } : {};
        after = { ...adv.advanceDatedItem({ ...o, ...prior }), completed: true, doneAt: now, doneOrSnoozedAt: now };
    } else {
        const marked = marks === null ? {} : { doneFor: marks };
        after = { ...sod.withoutWait(missTakenBack), completed: true, doneAt: now, ...marked, doneOrSnoozedAt: now };
    }
    return sod.withDoneOnDaily(missTakenBack, after, now);
}

function tapDone(item: any, fire: number, tapped: number, tap: 'alert' | 'list'): any {
    fakeNow = tapped;
    const shown = tap === 'alert' ? sod.alertFireOfItem(item, fire) : sod.rowFireOfItem(item, tapped);
    if (taps && taps.doneTapped) {
        const r = taps.doneTapped(item, shown, tapped, tap);
        return r === null ? item : r.item;
    }
    return doneOld(item, shown, tapped);
}

const cases: [string, any][] = [
    ['Monthly', { kind: 'monthly' }],
    ['2nd Thursday', { kind: 'monthly', weekdayOrdinal: 2, ordinalWeekday: 4 }],
    ['last Monday', { kind: 'monthly', weekdayOrdinal: -1, ordinalWeekday: 1 }],
    ['Wednesday after the 6th', { kind: 'monthly', afterWeekday: 3, afterDayCount: 6 }],
    ['Quarterly', { kind: 'quarterly' }],
    ['Every 30 days', { kind: 'quarterly', intervalDays: 30 }],
    ['Yearly', { kind: 'yearly' }],
    ['Birthday', { kind: 'birthdays', birthYear: 1950 }],
];
const only = process.argv[3];

for (const [name, changes] of cases) {
    if (only && name !== only) continue;
    for (const tap of ['alert', 'list'] as const) {
        const bad = { noTick: 0, missed: 0, lostNext: 0, errors: 0, runs: 0 };
        const firstBad: Record<string, string> = {};
        for (let made = 1; made <= 366; made += 1) {
            const start = new Date(2027, 0, made);
            let item: any = { id: 'x', label: 'x', kind: 'monthly', year: start.getFullYear(), month: start.getMonth(), day: start.getDate(), hour: 17, minute: 0, ...changes };
            try {
                fakeNow = start.getTime() - 1;
                const shaped = tr.translateReminderItem(item);
                let fire = lm.fireAfter(shaped, start.getTime() - 1);
                const undone = made % 3;
                for (let u = 0; u < undone; u += 1) fire = lm.fireAfter(shaped, fire);
                for (let round = 0; round < 3; round += 1) {
                    bad.runs += 1;
                    fakeNow = fire;
                    const next = lm.fireAfter(tr.translateReminderItem(item), fire);
                    const tapped = fire + 300000;
                    const done = tapDone(item, fire, tapped, tap);
                    fakeNow = tapped;
                    const label = `made ${start.toDateString()}, ${undone} undone, round ${round}`;
                    if (!sod.tickShowsNow(done, tapped)) { bad.noTick += 1; firstBad.noTick ??= label; }
                    fakeNow = fire + 86400000;
                    if (mc.missablesDueOnDays([done], [new Date(fire)]).length !== 0) { bad.missed += 1; firstBad.missed ??= label; }
                    fakeNow = tapped;
                    if (lm.fireAfter(tr.translateReminderItem(done), tapped) !== next) { bad.lostNext += 1; firstBad.lostNext ??= label; }
                    item = done;
                    fire = next;
                }
            } catch (e) {
                bad.errors += 1; firstBad.errors ??= String(e).slice(0, 120);
            }
        }
        console.log(`${name.padEnd(24)} ${tap.padEnd(5)} runs=${bad.runs} noTick=${bad.noTick} missed=${bad.missed} lostNext=${bad.lostNext} errors=${bad.errors}` +
            (Object.keys(firstBad).length ? `  first: ${JSON.stringify(firstBad)}` : ''));
    }
}
```

For build 128's copy, `done-run-128.ts`:

```ts
// Build 128's Done on dated kinds: is the day called missed at the next morning's roll?
// Done there sets the saved "completed" flag (the tick) and moves the date past now.
const tree = process.argv[2];
let fakeNow = Date.now();
const realDateNow = Date.now;
Date.now = () => fakeNow;
const tr = await import(`${tree}/scheduler/translators/translate.ts`);
const lm = await import(`${tree}/scheduler/leadmoments.ts`);
const mc = await import(`${tree}/scheduler/miss-candidates.ts`);
const health = await import(`${tree}/scheduler/health.ts`);
const adv = await import(`${tree}/modules/advance-dated-item.ts`);

const cases: [string, any][] = [
    ['Monthly', { kind: 'monthly' }],
    ['2nd Thursday', { kind: 'monthly', weekdayOrdinal: 2, ordinalWeekday: 4 }],
    ['last Monday', { kind: 'monthly', weekdayOrdinal: -1, ordinalWeekday: 1 }],
    ['Wednesday after the 6th', { kind: 'monthly', afterWeekday: 3, afterDayCount: 6 }],
    ['Quarterly', { kind: 'quarterly' }],
    ['Yearly', { kind: 'yearly' }],
    ['Birthday', { kind: 'birthdays', birthYear: 1950 }],
];
for (const [name, changes] of cases) {
    let missed = 0, runs = 0, errors = 0, firstErr = '';
    for (let made = 1; made <= 366; made += 1) {
        const start = new Date(2027, 0, made);
        let item: any = { id: 'x', label: 'x', kind: 'monthly', year: start.getFullYear(), month: start.getMonth(), day: start.getDate(), hour: 17, minute: 0, ...changes };
        try {
            for (let round = 0; round < 3; round += 1) {
                // The alert this version sets next, from its own walk.
                fakeNow = round === 0 ? start.getTime() - 1 : fakeNow;
                const shaped = tr.translateReminderItems([item], fakeNow)[0];
                const base = lm.baseMoment(shaped, fakeNow);
                if (!base) { errors += 1; firstErr ||= `no next for ${start.toDateString()}`; break; }
                const fire = base.moment;
                runs += 1;
                fakeNow = fire + 300000;
                const prior = { priorYear: item.year, priorMonth: item.month, priorDay: item.day };
                const done = { ...adv.advanceDatedItem({ ...item, ...prior }), completed: true };
                // Next morning's roll: due yesterday, not completed, has a time -> missed.
                fakeNow = new Date(new Date(fire).getFullYear(), new Date(fire).getMonth(), new Date(fire).getDate() + 1, 6).getTime();
                const due = mc.missablesDueOnDays([done], [new Date(fire)]);
                const misses = health.missesForRollover(due, 'k', 'y', false);
                if (misses.length) missed += 1;
                item = done;
                fakeNow = fire + 300000;
            }
        } catch (e) { errors += 1; firstErr ||= String(e).slice(0, 100); }
    }
    console.log(`${name.padEnd(24)} runs=${runs} tick=always (flag) missed=${missed} errors=${errors} ${firstErr}`);
}
void realDateNow;
```
