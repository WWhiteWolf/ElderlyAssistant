# Build sheet — the test clock build

I am in no hurry. I work alone. Be thorough. No shortcuts. Do not use an
easier way over the better or best way. If there is any question, check
the options or bring it to me. Do not put the same thing in more than
one place unless it is absolutely necessary. Do not make any edits
without an explicit Go.

In: the test clock build — the decisions, how it works, every code change
word for word, the second app's build settings, the Mac check, and the
long-run and mid-run tests it is for, by item. Out: the session building
it starts here and reads nothing else. The code quoted as "today" was
checked against the working tree on 2026-12-23, after the commit that
followed build 151; if a quoted passage no longer matches, stop and
compare before applying.

## What this is

A second copy of the app on Patrick's phone, named Reminders Test, with
its own data, whose clock he sets. Everything else in it is the real
app's code, unchanged. It is for the tests that wait on the calendar: a
leap year, the spring clock change, a reminder a month away, a backup a
week old. He sets the app's clock to the day before the one he wants to
see, leaves the app and comes back, and the app has lived through it.

The banners are not what it is for: an alert's buttons are not tried
here. What a test looks at is what the pages show: Daily, the row under a
reminder's name, the Calendar, the Log, the opening notice, and the
Scheduled Reminders page. The same-evening tests, which need an alert to
arrive, stay with the Merge files, which have their own sheet.

## The decisions

- The long-run and mid-run tests go to a test build whose clock he sets;
  the banners are not involved in it; the same-evening tests stay with the
  Merge files (Patrick).
- Claude proposed, and Patrick let stand with his go: the test build is a
  second app on the phone, with its own name and its own data; its Settings
  page has one control for the app's date and time.
- The test build sets the phone's alerts exactly as the real app does
  (Patrick, asked when the reading showed it the better way; the reasons
  are under **The alerts** below).
- Claude's, made in this sheet: the app's clock is the phone's clock plus
  an offset, so time keeps moving and a midnight roll can be watched; the
  offset is kept on the phone and not in backups; it can only be set
  ahead of the phone's clock; every place the app asks the time asks one
  module; nothing in the real build changes but the road the time comes by.

## The alerts

The test build hands the phone its alerts exactly as the real app does
(Patrick).

- The test build then differs from the real app in one thing only, its
  clock. What it proves is the real app.
- The alerts the test build sets are dated months ahead, so the phone
  holds them and never reaches them; no banner sounds. The clock can only
  be set ahead of the phone's, so no alert ever falls in the phone's past,
  where the phone would sound it at once.
- The Scheduled Reminders page, which reads what the phone holds, shows
  the time each alert is planned for; so does the App's log, whose
  alert-set lines carry the planned moment. That is how the spring clock
  change is read without a banner: the page says 2:30 AM, not 3:30 AM.
- With no alerts handed over, Scheduled Reminders would be empty in the
  test build, the spring-change test would have nothing to show, and the
  scheduler would need a test-only road around the phone.

## How it works

- `constants/app-clock.ts` is the one place the app asks what time it is.
  `appNow()` answers as `Date.now()` does, plus the offset, which is 0 in
  the real app. The 53 places that ask the clock today ask it instead.
- `constants/build-variant.ts` says whether this is the test clock build,
  reading the fact the build settings put in the app's config.
- `modules/test-clock.ts` keeps the offset on the phone under one saved
  name, reads it onto the clock at launch before anything draws or asks the
  time, sets it from Settings, refuses a moment behind the phone's clock,
  and saves through the Not Saved door like every other save. In the real
  build its read answers at once and nothing else in it is reached.
- `app/_layout.tsx` draws nothing until the clock is read, as it already
  holds the launch picture until the look is read.
- `app/settings.tsx` has a Test Clock section, drawn only in the test
  build: a row showing the app's clock, tapped to set it; and, while the
  clock runs ahead, a row that puts it back onto the phone's. Setting the
  clock runs the scheduler, which rolls the day over and sets the alerts.
  The opening notice speaks at the next opening, so after setting the clock
  he leaves the app and comes back.
- Back to the phone's time also runs the scheduler. The roll finds the
  last rolled day is not today and rolls; a saved day later than today
  gives no unprocessed days, as after a clock put right (`unprocessedDays`
  in `scheduler/miss-candidates.ts`), so nothing is called missed, and the
  day is written as today, so the rolls go on from the phone's day. He
  deletes his test reminders before tapping it, since their ticks and
  missed days belong to days still ahead.
- `app.config.js`, beside `app.json`, gives the test build its own name,
  app id, link scheme, and the config fact above. `eas.json` gets the
  `testclock` build profile that turns it on. `app.json` is untouched and
  stays the one home of everything shared.

## Where the code asks the clock today

Found by searching the app's code (`app`, `components`, `constants`,
`modules`, `scheduler`, the tests left out) for `Date.now()` and for
`new Date()` with nothing inside the brackets. No other form was found:
no `Date()` without `new`, no `performance.now`, no `Date.parse`.

| File | Places |
| --- | --- |
| `modules/reminder-items.ts` | 15 |
| `scheduler/scheduler.ts` | 9 |
| `app/item-edit.tsx` | 5 |
| `scheduler/translators/translate.ts` | 2 |
| `modules/options/holidays/page.tsx` | 2 |
| `modules/options/holidays/holiday-dates-screen.tsx` | 2 |
| `modules/not-saved.ts` | 2 |
| `modules/backup-export.ts` | 2 |
| `components/DateTimeControl.tsx` | 2 |
| `scheduler/notice.ts` | 1 |
| `scheduler/bannertap.ts` | 1 |
| `modules/row-lines.ts` | 1 |
| `modules/options/holidays/new-year-notice.ts` | 1 |
| `modules/history-log.ts` | 1 |
| `modules/assemble-form-item.ts` | 1 |
| `modules/apple-purchase.ts` | 1 |
| `app/settings.tsx` | 1 |
| `app/reminders.tsx` | 1 |
| `app/calendar.tsx` | 1 |
| `app/backup.tsx` | 1 |
| `app/_layout.tsx` | 1 |
| **Total** | **53** |

All 53 go through the one door, including the two that only measure a
half-second between taps in `DateTimeControl.tsx` and the two that make
ids from the moment in `item-edit.tsx` and `history-log.ts`. The offset is
a constant, so a half-second is still a half-second and an id is still
unique; and one door with no exceptions is what the Mac check can prove.

`docs-ref/make-test-set.ts` keeps its `Date.now()`: it runs on the Mac,
not on the phone.

## Step 1 — `constants/build-variant.ts`, whole, new

    // Which build this is.
    //
    // The real app and the test clock build are one code. The build settings
    // (`app.config.js`) put one fact in the app's config for the test clock
    // build, and this is the one place the app reads it. Everything the test
    // build does differently asks here.

    import Constants from 'expo-constants';

    /** True in the test clock build, the second app whose clock Patrick sets. */
    export const TEST_CLOCK_BUILD: boolean = Constants.expoConfig?.extra?.testClock === true;

## Step 2 — `constants/app-clock.ts`, whole, new

    // The app's clock: the one place the app asks what time it is.
    //
    // The real app answers with the phone's clock. The test clock build runs
    // ahead of it by an offset Patrick sets in Settings, so a day months away
    // can be lived through now. Every `Date.now()` and every empty `new Date()`
    // in the app's code asks here instead; `scheduler/tests/appclock.test.ts`
    // fails when one is written anywhere else.
    //
    // Plain, with no React Native, so the Mac tests load it. The offset is
    // handed in by `modules/test-clock.ts`, which keeps it on the phone; in the
    // real app nothing ever hands one in, and the clock is the phone's.

    let offsetMs = 0;

    /** The app's time now, in milliseconds since 1970, as `Date.now()` gives it. */
    export function appNow(): number {
        return Date.now() + offsetMs;
    }

    /** How far ahead of the phone's clock the app's clock runs: 0 in the real app. */
    export function appClockOffset(): number {
        return offsetMs;
    }

    /** Run the app's clock `ms` ahead of the phone's; 0 puts it back onto the phone's. */
    export function setAppClockOffset(ms: number): void {
        offsetMs = ms;
    }

## Step 3 — `constants/saved-names.ts`: the one name

Today, the last entry of `SAVED`:

        // The day Later was tapped on the New Year notice, in the form `dayKeyOf` writes.
        newYearLater: { name: 'new_year_later_day', backup: 'none' },
    } as const satisfies Record<string, SavedName>;

New:

        // The day Later was tapped on the New Year notice, in the form `dayKeyOf` writes.
        newYearLater: { name: 'new_year_later_day', backup: 'none' },
        // The test clock build only: how far ahead of the phone's clock the app's
        // clock runs, in milliseconds, kept by modules/test-clock.ts. Never
        // written by the real app, and not carried by a backup.
        testClockOffset: { name: 'test_clock_offset', backup: 'none' },
    } as const satisfies Record<string, SavedName>;

## Step 4 — `modules/test-clock.ts`, whole, new

    // The test clock, for the test clock build: the offset the app's clock runs
    // ahead of the phone's, kept on the phone so it survives a close.
    //
    // The real app has none of this. Its read answers at once, and the Settings
    // rows that set the clock are not drawn, so nothing here is ever reached.

    import { appClockOffset, setAppClockOffset } from '../constants/app-clock';
    import { TEST_CLOCK_BUILD } from '../constants/build-variant';
    import { SAVED } from '../constants/saved-names';
    import { changeNotSaved, savedOrSaid } from './not-saved';
    import { phoneStorage } from './phone-storage';

    /** The words the Not Saved pop-up uses for the clock. */
    const THE_CLOCK = "The app's clock";

    /**
     * Read the saved offset onto the app's clock, before anything draws or asks
     * the time. Over at once in the real app. While the phone will not hand the
     * offset over, the app lives by the phone's clock.
     */
    export async function readTestClock(): Promise<void> {
        if (!TEST_CLOCK_BUILD) return;
        try {
            const raw = await phoneStorage.getItem(SAVED.testClockOffset.name);
            const ms = raw === null ? 0 : Number(raw);
            setAppClockOffset(Number.isFinite(ms) && ms > 0 ? ms : 0);
        } catch {
            // The app lives by the phone's clock until the offset can be read.
        }
    }

    /** How a setting of the clock came out. 'behind' changed nothing. */
    export type SetClockOutcome = 'set' | 'behind' | 'notSaved';

    /**
     * Run the app's clock from `momentMs`, a moment ahead of the phone's clock.
     * A moment behind it is refused: the phone would sound every alert between
     * the two at once. One that could not be saved is said by the Not Saved
     * pop-up, and the clock is left as it was.
     */
    export async function setTestClock(momentMs: number): Promise<SetClockOutcome> {
        const ms = momentMs - Date.now();
        if (ms < 0) return 'behind';
        const saved = await savedOrSaid(
            () => phoneStorage.setItem(SAVED.testClockOffset.name, String(ms)),
            SAVED.testClockOffset.name,
            changeNotSaved(THE_CLOCK),
        );
        if (!saved) return 'notSaved';
        setAppClockOffset(ms);
        return 'set';
    }

    /** Put the app's clock back onto the phone's. The answer is whether that was saved. */
    export async function clearTestClock(): Promise<boolean> {
        const saved = await savedOrSaid(
            () => phoneStorage.removeItem(SAVED.testClockOffset.name),
            SAVED.testClockOffset.name,
            changeNotSaved(THE_CLOCK),
        );
        if (saved) setAppClockOffset(0);
        return saved;
    }

    /** True while the app's clock runs ahead of the phone's. */
    export function testClockSet(): boolean {
        return appClockOffset() !== 0;
    }

The one `Date.now()` in this file is the phone's clock on purpose: the
offset is measured from it. The Mac check in Step 10 allows it here and in
`constants/app-clock.ts`, and nowhere else.

## Step 5 — the 53 places ask the app's clock

In every file below, each `Date.now()` becomes `appNow()` and each empty
`new Date()` becomes `new Date(appNow())`; nothing else on the line
changes. Each file gets one import line, in the file's own style: the
files under `app`, `components`, `modules/apple-purchase.ts`,
`modules/backup-export.ts`, `modules/reminder-items.ts` and the three
holiday files write their imports without `.ts`; the rest write `.ts`.
The import goes with the file's other imports from `constants`.

**`app/_layout.tsx`** — import `import { appNow } from '../constants/app-clock';`

    line 145:  logOpened: () => appLog.opened(Date.now()),
          →    logOpened: () => appLog.opened(appNow()),

**`app/backup.tsx`** — import `import { appNow } from '../constants/app-clock';`

    line 88:   const backup = readBackup(await new File(result.assets[0].uri).text(), Date.now());
          →    const backup = readBackup(await new File(result.assets[0].uri).text(), appNow());

**`app/calendar.tsx`** — import `import { appNow } from '../constants/app-clock';`

    line 64:   const now = new Date();
          →    const now = new Date(appNow());

**`app/item-edit.tsx`** — import `import { appNow } from '../constants/app-clock';`

    line 76:   return new Date(new Date().setHours(PICKER_HOUR, 0, 0, 0));
          →    return new Date(new Date(appNow()).setHours(PICKER_HOUR, 0, 0, 0));
    line 81:   return Date.now().toString();
          →    return appNow().toString();
    line 121:  const [pendingDay, setPendingDay] = useState(() => new Date().getDay());
          →    const [pendingDay, setPendingDay] = useState(() => new Date(appNow()).getDay());
    line 218:  ? (birthYearOf(found, new Date().getFullYear()) ?? saved.year)
          →    ? (birthYearOf(found, new Date(appNow()).getFullYear()) ?? saved.year)
    line 336:  const now = Date.now();
          →    const now = appNow();

**`app/reminders.tsx`** — import `import { appNow } from '../constants/app-clock';`

    line 91:   const at = Date.now();
          →    const at = appNow();

**`app/settings.tsx`** — import `import { appNow } from '../constants/app-clock';` (Step 8 adds more)

    line 267:  if (!(await writeClockTime(phoneStorage, editingWhich, pendingTime, Date.now()))) return;
          →    if (!(await writeClockTime(phoneStorage, editingWhich, pendingTime, appNow()))) return;

**`components/DateTimeControl.tsx`** — import `import { appNow } from '../constants/app-clock';`

    line 221:  if (Date.now() < ignoreOpenUntil.current) return;
          →    if (appNow() < ignoreOpenUntil.current) return;
    line 229:  ignoreOpenUntil.current = Date.now() + 500;
          →    ignoreOpenUntil.current = appNow() + 500;

**`modules/apple-purchase.ts`** — import `import { appNow } from '../constants/app-clock';`

    line 162:  const waits = addingAndChangingWaitsNow(Platform.OS === 'ios', current, new Date());
          →    const waits = addingAndChangingWaitsNow(Platform.OS === 'ios', current, new Date(appNow()));

**`modules/assemble-form-item.ts`** — import `import { appNow } from '../constants/app-clock.ts';`

    line 147:  const now = parts.nowMs ?? Date.now();
          →    const now = parts.nowMs ?? appNow();

**`modules/backup-export.ts`** — import `import { appNow } from '../constants/app-clock';`

    line 42:   const now = new Date();
          →    const now = new Date(appNow());
    line 87:   const now = Date.now();
          →    const now = appNow();

**`modules/history-log.ts`** — import `import { appNow } from '../constants/app-clock.ts';`

    line 156:  let next = Date.now();
          →    let next = appNow();

**`modules/not-saved.ts`** — import `import { appNow } from '../constants/app-clock.ts';`

    line 101:  void recordSave({ at: Date.now(), what: 'saved', which });
          →    void recordSave({ at: appNow(), what: 'saved', which });
    line 105:  void recordSave({ at: Date.now(), what: 'not-saved', which, said, problem: problemText(problem) });
          →    void recordSave({ at: appNow(), what: 'not-saved', which, said, problem: problemText(problem) });

**`modules/options/holidays/holiday-dates-screen.tsx`** — import `import { appNow } from '../../../constants/app-clock';`

    line 29:   const year = new Date().getFullYear();
          →    const year = new Date(appNow()).getFullYear();
    line 40:   year: new Date().getFullYear(),
          →    year: new Date(appNow()).getFullYear(),

**`modules/options/holidays/new-year-notice.ts`** — import `import { appNow } from '../../../constants/app-clock';`

    line 36:   const now = Date.now();
          →    const now = appNow();

**`modules/options/holidays/page.tsx`** — import `import { appNow } from '../../../constants/app-clock';`

    line 46:   const thisYear = new Date().getFullYear();
          →    const thisYear = new Date(appNow()).getFullYear();
    line 216:  start={ownDayOn('', new Date(), comesOnce)}
          →    start={ownDayOn('', new Date(appNow()), comesOnce)}

**`modules/reminder-items.ts`** — import `import { appNow } from '../constants/app-clock';`

    line 39:   return pushBackChoicesNow(item, Date.now());
    line 52:   const now = Date.now();
    line 117:  return replaceWith(backup, Date.now(), {
    line 125:  await appLog.appLine({ at: Date.now(), what: 'replace' });
    line 147:  await appLog.appLine({ at: Date.now(), what: 'merge', count: added.length });
    line 149:  at: Date.now(), id: one.id, kind: one.kind, name: one.label, what: 'made', from: 'page',
    line 177:  const waited = pushBackTapped(one, due, push, Date.now(), tap);
    line 186:  at: Date.now(),
    line 214:  const tappedAt = Date.now();
    line 258:  const tappedAt = Date.now();
    line 291:  at: Date.now(),
    line 310:  at: Date.now(), id, kind: taken.kind, name: taken.label, what: 'deleted', from: 'page',
    line 326:  at: Date.now(), id, kind: taken.kind, name: taken.label,
    line 359:  return skipTapped(item, due, Date.now(), 'list') !== null;
    line 363:  return onDailyToday(item, Date.now());

Each `Date.now()` above becomes `appNow()`; fifteen lines, nothing else
on them changes.

**`modules/row-lines.ts`** — import `import { appNow } from '../constants/app-clock.ts';`

    line 28:   export function formatItemWhen(item: ReminderItem, now: number = Date.now()): string {
          →    export function formatItemWhen(item: ReminderItem, now: number = appNow()): string {

**`scheduler/bannertap.ts`** — import `import { appNow } from '../constants/app-clock.ts';`

    line 114:  at: Date.now(),
          →    at: appNow(),

**`scheduler/notice.ts`** — import `import { appNow } from '../constants/app-clock.ts';`

    line 53:   const today = dayKeyOf(Date.now());
          →    const today = dayKeyOf(appNow());

**`scheduler/scheduler.ts`** — import `import { appNow } from '../constants/app-clock.ts';`

    line 109:  const now = Date.now();
    line 130:  const at = Date.now();
    line 158:  await changeSavedReminderItems((items) => oneTimesAsAppointments(items, Date.now()));
    line 165:  const now = new Date();
          →    const now = new Date(appNow());
    line 227:  const now = Date.now();
    line 308:  const startOfToday = startOfDay(Date.now());
    line 556:  at: Date.now(),
    line 569:  const now = Date.now();
    line 601:  at: Date.now(),

Line 165 is shown with its new form; on the other eight, `Date.now()`
becomes `appNow()` and nothing else changes. `new Date(trigger.at)` on
line 422 is not a clock ask and stays.

**`scheduler/translators/translate.ts`** — import `import { appNow } from '../../constants/app-clock.ts';`

    line 657:  nowMs: number = Date.now(),
          →    nowMs: number = appNow(),
    line 688:  nowMs: number = Date.now(),
          →    nowMs: number = appNow(),

## Step 6 — `app/_layout.tsx`: nothing draws until the clock is read

The launch picture already stays up until the saved look is read. The
clock joins that wait, and the pages are not mounted until it is read, so
no page's first read of its list happens on the phone's clock.

Imports, today:

    import { appLog } from '../modules/app-log';
    import { phoneStorage } from '../modules/phone-storage';

New (the app-clock import from Step 5 is the first line):

    import { appNow } from '../constants/app-clock';
    import { appLog } from '../modules/app-log';
    import { phoneStorage } from '../modules/phone-storage';
    import { readTestClock } from '../modules/test-clock';

The state, today:

      const housingReady = preferencesReady && rootNavigationState?.key != null;
      const [openingReady, setOpeningReady] = useState(false);

New:

      const [clockReady, setClockReady] = useState(false);
      const housingReady = preferencesReady && clockReady && rootNavigationState?.key != null;
      const [openingReady, setOpeningReady] = useState(false);

The launch picture's effect, today:

      // The saved look is on; the launch picture can go.
      useEffect(() => {
        if (!preferencesReady) return;
        void SplashScreen.hideAsync().catch(() => {
          // Already gone; nothing to let go of.
        });
      }, [preferencesReady]);

New, with the clock's own read above it:

      // The app's clock is read before anything draws or asks the time. In the
      // real app there is nothing to read, and this is over at once.
      useEffect(() => {
        void readTestClock().finally(() => setClockReady(true));
      }, []);

      // The saved look is on and the clock is read; the launch picture can go.
      useEffect(() => {
        if (!preferencesReady || !clockReady) return;
        void SplashScreen.hideAsync().catch(() => {
          // Already gone; nothing to let go of.
        });
      }, [preferencesReady, clockReady]);

The comment above `SplashScreen.preventAutoHideAsync()` near the top,
today: "The launch picture stays up until the saved look has been read".
New: "The launch picture stays up until the saved look and the app's
clock have been read". The rest of that comment stands.

The pages, today:

        <Stack
          screenOptions={{ headerShown: false, orientation: Platform.OS === 'android' ? 'portrait_up' : 'default', gestureEnabled: false, fullScreenGestureEnabled: false }}
          screenListeners={{
            state: (change) => pagesOpenAre(change.data.state.routes.map((page) => page.name), SEE_THROUGH_PAGES),
          }}
        >
          {SEE_THROUGH_PAGES.map((name) => (
            <Stack.Screen key={name} name={name} options={SEE_THROUGH_PAGE} />
          ))}
        </Stack>

New: the same, inside `{clockReady && ( … )}`:

        {clockReady && (
          <Stack
            screenOptions={{ headerShown: false, orientation: Platform.OS === 'android' ? 'portrait_up' : 'default', gestureEnabled: false, fullScreenGestureEnabled: false }}
            screenListeners={{
              state: (change) => pagesOpenAre(change.data.state.routes.map((page) => page.name), SEE_THROUGH_PAGES),
            }}
          >
            {SEE_THROUGH_PAGES.map((name) => (
              <Stack.Screen key={name} name={name} options={SEE_THROUGH_PAGE} />
            ))}
          </Stack>
        )}

Until the pages are mounted there is no root navigation state, so
`housingReady` stays false and the opening does not begin; once they are,
the opening runs as today. The line of Step 5 (`logOpened`) is the only
other change in this file.

## Step 7 — `constants/dates.ts`: a moment's clock time, once

The Settings section below needs a moment's hour and minute as the time
wheels hold them. `twelveHourTimeOf` already makes that sum on its way to
the words; the sum gets a name of its own, and the words use it. **If
`timeOfDayAt` is already in `constants/dates.ts`, from Step 1 of the Merge
files sheet, skip this step.**

Today:

    /** A moment's time of day as the app writes it: "2:05 PM". */
    export function twelveHourTimeOf(stamp: number): string {
        const when = new Date(stamp);
        return twelveHourTime(when.getHours(), when.getMinutes());
    }

New:

    /** A moment's clock time, as the time wheels hold one. */
    export function timeOfDayAt(stamp: number): TimeOfDay {
        const when = new Date(stamp);
        return { hour: when.getHours(), minute: when.getMinutes() };
    }

    /** A moment's time of day as the app writes it: "2:05 PM". */
    export function twelveHourTimeOf(stamp: number): string {
        const at = timeOfDayAt(stamp);
        return twelveHourTime(at.hour, at.minute);
    }

## Step 8 — `app/settings.tsx`: the Test Clock section

Imports, today:

    import DateTimeControl from '../components/DateTimeControl';
    …
    import { twelveHourTime, type TimeOfDay } from '../constants/dates';
    import { APP_NAME, PAGE_LABELS } from '../constants/page-names';
    …
    import { setAlerts } from '../modules/reminder-items';

New (with the app-clock line from Step 5):

    import DateTimeControl from '../components/DateTimeControl';
    …
    import { appNow } from '../constants/app-clock';
    import { TEST_CLOCK_BUILD } from '../constants/build-variant';
    import { DAY_NAMES, MONTH_NAMES, civilDayOf, timeOfDayAt, timeOn, twelveHourTime, twelveHourTimeOf, type TimeOfDay } from '../constants/dates';
    import { APP_NAME, PAGE_LABELS } from '../constants/page-names';
    …
    import { setAlerts } from '../modules/reminder-items';
    import { clearTestClock, setTestClock, testClockSet } from '../modules/test-clock';

After `CLOCK_TIME_ROWS`, new:

    /** The app's clock as the Test Clock row shows it: "Sun, Mar 14, 2027 at 2:31 AM". */
    function appClockText(stamp: number): string {
        const when = new Date(stamp);
        return `${DAY_NAMES[when.getDay()]}, ${MONTH_NAMES[when.getMonth()]} ${when.getDate()}, ${when.getFullYear()} at ${twelveHourTimeOf(stamp)}`;
    }

In `SettingsScreen`, after the `pendingTime` state, new:

        // The Test Clock pop-up, in the test clock build only: the day and the
        // clock time being picked for the app's clock.
        const [showClockModal, setShowClockModal] = useState(false);
        const [pendingClockDay, setPendingClockDay] = useState<Date>(() => new Date(appNow()));
        const [pendingClockTime, setPendingClockTime] = useState<TimeOfDay>(() => timeOfDayAt(appNow()));

After `saveUserName`, new:

        const openClockEditor = () => {
            const now = appNow();
            setPendingClockDay(new Date(now));
            setPendingClockTime(timeOfDayAt(now));
            setShowClockModal(true);
        };

        // The clock set, the scheduler runs as it does after a Settings time: the
        // day rolls over and the alerts are set. The opening notice speaks at the
        // next opening.
        const saveClock = async () => {
            const moment = timeOn(civilDayOf(pendingClockDay.getTime()), pendingClockTime.hour, pendingClockTime.minute);
            const outcome = await setTestClock(moment);
            if (outcome === 'behind') {
                Alert.alert("The app's clock", "The app's clock can only be set ahead of the phone's time.");
                return;
            }
            if (outcome !== 'set') return;
            setShowClockModal(false);
            await setAlerts();
        };

        const backToPhoneTime = async () => {
            if (!(await clearTestClock())) return;
            await setAlerts();
        };

In the page, between the Feedback card and the version line, new:

                        {TEST_CLOCK_BUILD && (
                            <>
                                <Text style={styles.sectionHeader}>Test Clock</Text>
                                <Card atPageWidth>
                                    <TouchableOpacity style={styles.settingRow} onPress={openClockEditor}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.settingLabel}>The app's clock</Text>
                                            <Text style={styles.settingHint}>{testClockSet() ? "Running ahead of the phone's clock" : "The phone's own time"}</Text>
                                        </View>
                                        <Text style={styles.settingValue}>{appClockText(appNow())}</Text>
                                    </TouchableOpacity>
                                    {testClockSet() && (
                                        <TouchableOpacity style={[styles.settingRow, styles.settingRowBorder]} onPress={backToPhoneTime}>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.settingLabel}>Back to the phone's time</Text>
                                            </View>
                                            <Text style={styles.settingArrow}>›</Text>
                                        </TouchableOpacity>
                                    )}
                                </Card>
                            </>
                        )}

After the Settings time pop-up's `</Cover>`, new:

                    <Cover visible={showClockModal}>
                        <Popup
                            title="The app's clock"
                            quiet="Cancel"
                            onQuiet={() => setShowClockModal(false)}
                            solid="Save"
                            onSolid={saveClock}
                        >
                            <DateTimeControl
                                mode="datetime"
                                value={pendingClockDay}
                                onChange={setPendingClockDay}
                                time={pendingClockTime}
                                onTimeChange={setPendingClockTime}
                                dateLabel="Day"
                                timeLabel="Time"
                            />
                        </Popup>
                    </Cover>

The date control hands back the picked day at noon; `civilDayOf` takes
the day from it and `timeOn` puts the picked clock time on that day. The
row's clock text is drawn when the page draws; it is fresh each time the
page is seen, because the page re-reads then.

The Mac check "A page never saves by itself" holds: the page saves
nothing itself; `modules/test-clock.ts` does, through the Not Saved door.

## Step 9 — the second app: `app.config.js`, new, and `eas.json`

Expo reads `app.json`, then hands it to `app.config.js` as `config`. For
every build but the test clock build the file hands it back unchanged, so
`app.json` stays the one home of everything the two builds share.

`app.config.js`, whole, at the project root beside `app.json`:

    // The app's settings live in app.json. This file changes only what the test
    // clock build needs: its own name, app id and link scheme, so it sits beside
    // the real app on the phone with its own data, and the one fact the app reads
    // in constants/build-variant.ts. The switch is the build variable
    // APP_VARIANT, set by the testclock profile in eas.json and by nothing else.

    const testClock = process.env.APP_VARIANT === 'testclock';

    module.exports = ({ config }) => (testClock
        ? {
            ...config,
            name: 'Reminders Test',
            scheme: 'elderlyassistant-test',
            ios: { ...config.ios, bundleIdentifier: 'com.molliedog.ElderlyAssistant.test' },
            android: { ...config.android, package: 'com.molliedog.ElderlyAssistant.test' },
            extra: { ...config.extra, testClock: true },
        }
        : config);

`extra` is spread from `config` so the EAS project id in `app.json` is
kept; without that spread the build would not know its project.

`eas.json`, the `build` section, today:

        "preview": {
          "distribution": "internal"
        },
        "production": {
          "autoIncrement": true
        }

New:

        "preview": {
          "distribution": "internal"
        },
        "testclock": {
          "distribution": "internal",
          "env": {
            "APP_VARIANT": "testclock"
          }
        },
        "production": {
          "autoIncrement": true
        }

Proving it on the Mac, from the project folder, before any build:

    APP_VARIANT=testclock npx expo config --type public | grep -E '"name"|bundleIdentifier|testClock|scheme'
    npx expo config --type public | grep -E '"name"|bundleIdentifier|testClock|scheme'

The first shows `Reminders Test`, `com.molliedog.ElderlyAssistant.test`,
`elderlyassistant-test` and `testClock: true`; the second shows the real
app's values and no `testClock`.

**Patrick's build**, in the form of his commands in `docs/connect-submit.md`:

    eas build --platform ios --profile testclock

It is an internal-distribution build: the EAS build page gives an
install link to open on the phone, and no App Store Connect step. The
first build for the new app id will ask EAS to make credentials for it;
the answers are the ones his production build took. Whether his phone is
already registered with EAS as an ad hoc device was not checked; if the
build says no device is registered, `eas device:create` registers it
through a link opened on the phone, once.

The test app keeps the real app's icon; the name under it, Reminders
Test, tells them apart. The name inside the app, `APP_NAME`, stays Daily
Reminders: it is the app's name, and this is a copy of the app.

## Step 10 — the Mac check: `scheduler/tests/appclock.test.ts`, and the shared walker

The walker that lists every file of the app's own code lives today in
`scheduler/tests/notsaved.test.ts` as `appFiles()`. Two tests now need it,
so it moves to a file of its own, and both import it.

`scheduler/tests/app-files.ts`, whole, new:

    // Every file of the app's own code, by its place in the project, for the
    // checks that read the code itself. The tests are left out.

    import { readFileSync, readdirSync } from 'node:fs';
    import { dirname, join, relative } from 'node:path';
    import { fileURLToPath } from 'node:url';

    export const PROJECT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

    /** Every file of the app's own code, by its place in the project. The tests are left out. */
    export function appFiles(): Record<string, string> {
        const files: Record<string, string> = {};
        for (const folder of ['app', 'components', 'constants', 'modules', 'scheduler']) {
            for (const entry of readdirSync(join(PROJECT, folder), { recursive: true, withFileTypes: true })) {
                const place = relative(PROJECT, join(entry.parentPath, entry.name));
                if (!entry.isFile() || !/\.tsx?$/.test(place) || place.startsWith(join('scheduler', 'tests'))) continue;
                files[place] = readFileSync(join(PROJECT, place), 'utf8');
            }
        }
        return files;
    }

In `scheduler/tests/notsaved.test.ts`: the `PROJECT` line and the
`appFiles` function (today's lines 64 to 77) come out, and
`import { appFiles } from './app-files.ts';` goes in with the imports.
`readFileSync`, `readdirSync`, `relative`, `dirname`, `fileURLToPath` and
`join` are then imported there only if something else in the file still
uses them; the building session checks with `npx tsc`, which names an
unused import.

`scheduler/tests/appclock.test.ts`, whole, new:

    import { appClockOffset, appNow, setAppClockOffset } from '../../constants/app-clock.ts';
    import { appFiles } from './app-files.ts';
    import { assert, assertSame, test } from './runner.ts';

    /** The two files allowed to ask the phone's clock: the door itself, and the offset measured from it. */
    const ASKS_THE_PHONE = ['constants/app-clock.ts', 'modules/test-clock.ts'];

    export function runAppClockTests(): void {
        test("The app's clock is the phone's when nothing has moved it", () => {
            assertSame(appClockOffset(), 0, 'no offset');
            const gap = appNow() - Date.now();
            assert(gap >= 0 && gap < 1000, 'within the same second');
        });

        test("The app's clock runs ahead by the offset, and comes back", () => {
            const day = 24 * 60 * 60 * 1000;
            setAppClockOffset(day);
            const gap = appNow() - Date.now();
            assert(gap >= day && gap < day + 1000, 'a day ahead');
            setAppClockOffset(0);
            assertSame(appClockOffset(), 0, 'back on the phone');
        });

        test("Only the clock asks the phone's clock", () => {
            const asking = Object.entries(appFiles())
                .filter(([place]) => !ASKS_THE_PHONE.includes(place))
                .filter(([, text]) => /\bDate\.now\(\)|new Date\(\s*\)/.test(text))
                .map(([place]) => place);
            assertSame(asking, [], 'everything else asks appNow()');
        });
    }

`scheduler/tests/run-all.ts`: `import { runAppClockTests } from './appclock.test.ts';`
goes with the other imports, and `runAppClockTests();` with the other
calls, in the same shape as `runPurchaseStandingTests`.

The suite today has 1094 checks; `docs/testing.md` keeps the count, and
is brought to the new number when the suite is run after the build.

## The tests on the phone — long-run and mid-run, by item

All in Reminders Test. Its clock is set on Settings, under Test Clock:
tap the row, pick the day and the time, tap Save. After each setting,
leave the app and come back, so the opening notice can speak. "Set the
clock to the night before" means a few minutes before midnight of the day
named, so the roll into that day can be watched. Each test reminder is
made in the test app itself, on its page's + Add.

The clock can be set only ahead of the phone's time, or put back onto it,
so the tests are taken in the order of their dates, nearest first, each
reminder made when its test begins, with the clock where the tests before
it left it. The fixed dates run: Clock 1 and Clock 13 on January 31, 2027;
Clock Three on February 28, 2027; Clock 2 on March 14, 2027; Clock 13 on
through July 2027; Clock 10, 11 and 12 on the December 31 before the next
New Year's Day; Clock Three again on February 29, 2028; and Clock 4 last,
in 2028 to 2032. The tests whose dates are counted from the day they
begin, Clock 5, 6, 7, 8 and 9 and item 5's backup, fit in wherever the
clock stands. The 2027 dates assume the build is on his phone before
January 31, 2027; if it is not, they are to be redone, since the same
dates a year on fall in a leap year, which changes the answers. A test
reminder is deleted when its test is done, so it is not called missed at
every later jump.

**Item 1 — Delay 1 Month moves 30 days.**
Make a Monthly named Clock 1, dated the 31st, at 9:00 AM.
Set the clock to Sunday, January 31, 2027 at 9:05 AM.
Open Monthly, tap Snooze on the row of Clock 1, tap Delay 1 Month.
The row should say Tue, Mar 2.

**Item 1 — a reminder between 2 and 3 in the morning, after the spring clock change.**
Make a Daily named Clock 2, at 2:30 AM.
Set the clock to Sunday, March 14, 2027 at 9:00 AM.
Open Scheduled Reminders.
Clock 2 should be listed for Monday, March 15 at 2:30 AM, not 3:30 AM.

**Item 1 — a February 29 birthday in a year without one.**
Make a Birthday named Clock Three, dated February 29, born 1952.
Set the clock to the night before Sunday, February 28, 2027.
On February 28, Daily should show Clock Three due today.
Tap Snooze on its row: the Snoozes should be offered, and no Then and no Next Day.
Set the clock to the night before Tuesday, February 29, 2028.
On February 29, 2028, Daily should show Clock Three due today.

**Item 14 — a day of your own on February 29.**
Set the clock to any day in 2028.
Make a Monthly named Clock 4, and on its Holidays add a day of your own on February 29.
Set the clock to any day in 2029.
Open Holidays on Clock 4: the day should show as February 28.
Set the clock to any day in 2032: it should show as February 29.

**Item 1 — the opening notice names the day when it was not yesterday.**
Make a Daily named Clock 5, at 9:00 AM, with If it is missed set to Hold it until I delete it.
Set the clock to two days later at 9:05 AM, leave the app and come back.
The opening notice should name the day, as "Clock 5 from Mon Jan 11 is hanging!", not "yesterday".

**Items 16 and 1 — a flexible Weekly.**
Make a Weekly named Clock 6, on Monday at 10:00 AM, with Flexible on.
Set the clock to the Wednesday of the week after, at 10:30 AM.
Tap Done on its row: the line under its name should say Wednesday.
While the tick shows, open it on Edit, change its time to 11:00 AM, and Save.
Set the clock to the next Wednesday at 11:05 AM.
Daily should show Clock 6 due, not done.

**Items 3 and 8 — a Weekly done twice, and un-checked.**
Make a Weekly named Clock 7, on today's weekday, at 9:00 AM.
Set the clock to 9:05 AM today if it has not passed.
Tap Done twice, quickly, on its row: one tick, one line on the Weekly log.
Un-check it: the tick should go.
Tap Done once more.
Set the clock to the same weekday next week at 9:05 AM.
Daily should show Clock 7 due again.

**Item 8 — a Monthly set by weekday, Done and un-checked, and one left undone.**
Make a Monthly named Clock 8, with Same Day Nth Week set to the first Tuesday, at 9:00 AM, in a month whose first Tuesday has gone by.
Tap Done on its row: the tick should show. Leave the page and come back: it should stay.
Un-check it: the tick should go.
Set the clock to the next first Tuesday at 9:05 AM, and tap Done on its row.
Set the clock to the next morning: Clock 8 should not be called missed.
Set the clock to the first Tuesday after that at 9:05 AM, and leave it undone.
Set the clock to the day after: the row should still show the undone one's date, the missed message should have no buttons, and the row's Snooze should not show.
Set the clock to the following first Tuesday at 9:05 AM: the row should show that new date.
Tap Done: the missed message should go.

**Item 3 — a Monthly skipped, and its next one.**
Make a Monthly named Clock 9, dated the 10th, at 9:00 AM.
Set the clock to the 10th at 9:05 AM, and tap Skip on its row.
Set the clock to the 10th of the next month at 9:05 AM.
Daily should show Clock 9 due, and Done on its row should work.

**Item 11 — a reminder moved off a holiday.** Clock 10, 11 and 12 share
one morning, the December 31 before the next New Year's Day.
Make an Appointment named Clock 10 on the next New Year's Day at 10:00 AM, with Holidays set to Day before and New Year's Day ticked.
Its row should say Dec 31.
Set the clock to that December 31 at 9:00 AM: Clock 10 should be on Daily.
The same morning, make a Monthly named Clock 11, dated the 1st at 10:00 AM, moved the same way.
Its row should say Dec 31. Tap Done on its row: the row should say Feb 1.
Make Clock 12, under item 12, the same morning.
Set the clock to New Year's Day at 9:00 AM: Clock 10 should not be called missed.

**Item 12 — a change to Holidays starts the reminder over.**
On the December 31 morning of item 11, make a Monthly named Clock 12, dated the 1st at 10:00 AM, with Holidays set to Day before and New Year's Day ticked.
Set the clock to 10:05 AM that day, and tap Skip on its row.
Open it on Edit, change Day before to Day after, and Save.
After item 11's New Year's Day look, set the clock to January 2 at 10:05 AM: Daily should show Clock 12 due.
Tap Skip on its row again. Open it on Edit and Save without changing anything.
Set the clock to the next day: it should still show Skipped, not due.

**Item 22 — a Monthly dated the 31st keeps the 31st.**
Make a Monthly named Clock 13, dated January 31, 2027, at 9:00 AM.
Set the clock to January 31, 2027 at 9:05 AM, and tap Done: the row should say Feb 28.
Set the clock to February 28 at 9:05 AM, and tap Done: Mar 31.
Set the clock to March 31 at 9:05 AM, and tap Done: Apr 30.
Open it on Edit, change only its note, and Save: the row should still say Apr 30.
Set the clock to April 30 at 9:05 AM, and tap Done: May 31.
Open it on Edit, set its date to April 30, and Save.
Set the clock to May 31 at 9:05 AM, and tap Done: the row should say Jun 30, and the month after that, Jul 30.

**Item 5 — Replace from a backup a week or more old.**
On the test app's Backup page, Export a backup.
Set the clock to eight days later.
Replace from that backup.
The eight days should not be called missed.
A missed line from before the backup should come back only if it would still be showing, as on a reminder set to Hold it until I delete it.

**Not here, and nowhere yet.** The birthday early reminder's OK counting
for next year, in item 9, needs the OK on a banner. The spring-change
alert sounding at its own time, rather than being planned for it, also
needs a banner. Both are left for a sitting that decides to wait for the
real date.

## The order of the steps, and the checks

1. Steps 1, 2 and 3: the two new modules and the saved name.
2. Step 4: `modules/test-clock.ts`.
3. Step 5: the 53 places, file by file. Then `npx tsc`, then the suite:
   `node --experimental-strip-types scheduler/tests/run-all.ts`.
4. Steps 6, 7 and 8: the opening, the helper and the Settings section. `npx tsc` again.
5. Step 10: the shared walker and the new check. The suite again: the new
   check fails until every one of the 53 is through the door, and passes
   when it is.
6. Step 9: `app.config.js` and `eas.json`, proved with the two `expo config`
   lines.
7. Patrick commits, then builds with the `testclock` profile and installs
   from the build page's link. The real app on the phone is not touched.
8. On the phone: Settings in Reminders Test shows the Test Clock section;
   the real app's Settings does not. Set the clock a day ahead, leave and
   come back: the opening notice speaks for what the day roll found.

## Left out on purpose, so no one reopens it by accident

- **The free month.** No change. Apple gives the test app no download
  day, since it is never on the App Store, and with no day the purchase
  code never locks: `if (downloadMs == null) return false;` in
  `modules/purchase-standing.ts`. The pretend clock cannot end a trial that
  never began.
- **The alerts.** Left exactly as the real app sets them (Patrick); the
  reasons are under **The alerts** above.
- **The Scheduled Reminders page.** No change: it shows what the phone
  holds, which is the planned times.
- **The ids and the half-second between taps.** They go through the door
  with everything else; the offset is constant, so nothing about them
  changes, and one door with no exceptions is what the check proves.
- **The app's name inside the app.** `APP_NAME` stays Daily Reminders.
- **`docs/clock-places.md`.** It describes the app before this build, and
  is stale already. When the build is in, the index line for it changes or
  the file retires; that is a docs decision for the close of that sitting.
- **The Merge files.** Their own sheet; the same-evening tests are theirs.
- **The test-set script's own clock-time sum.** `docs-ref/make-test-set.ts`
  has a `timeOfMoment` of its own that does what `timeOfDayAt` now does. It
  is a Mac script, and the Merge files' sheet is the one that touches it;
  it moves to `timeOfDayAt` there.
- **A test icon.** The name under the icon tells the two apps apart. An
  icon of its own can be added later without touching anything here.
