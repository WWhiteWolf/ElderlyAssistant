// Tests for a tap on Done, Skip or a push-back (modules/taps.ts).
//
// Each tap says which time it is for. A second tap for the same time, or an
// old alert for a time the reminder no longer has, changes nothing.

import { doneTapped, pushBackTapped, skipTapped, unchecked } from '../../modules/taps.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { clearSpentSnoozes, clearSpentTicks } from '../dailyreset.ts';
import { remindersFor } from '../remindersfor.ts';
import { alertFireOfItem, doneOnDate, onDailyToday, rowFireOfItem, skippedOnDate, snoozedLineShows, tickShowsNow } from '../shown-on-date.ts';
import { missablesDueOnDays } from '../miss-candidates.ts';
import { fireAfter } from '../leadmoments.ts';
import { translateReminderItem } from '../translators/translate.ts';
import { setEnteredHolidayDates } from '../../modules/options/holidays/holiday-lists.ts';
import { withHolidayChange } from '../../modules/options/holidays/meaning.ts';
import { optionValuesFromItem } from '../../modules/options/all-options.ts';
import { assembleFormItem } from '../../modules/assemble-form-item.ts';
import { CLOCK } from './helpers.ts';
import { assert, assertSame, test } from './runner.ts';

// A moment in December 2026, or the month given, counted from 0. December 14
// 2026 is a Monday.
function dec(day: number, hour = 12, minute = 0, month = 11, year = 2026): number {
    return new Date(year, month, day, hour, minute, 0, 0).getTime();
}

const DUE = dec(14, 17);
const TAP = dec(14, 17, 5);
const AGAIN = TAP + 1000;

const dated = { year: 2026, month: 11, day: 14, hour: 17, minute: 0 };
const weekly: ReminderItem = { id: 'w', label: 'Trash', kind: 'weekly', day: 1, hour: 17, minute: 0, timeSetAt: dec(1, 9, 0, 9) };
const monthly: ReminderItem = { id: 'm', label: 'Filter', kind: 'monthly', ...dated };
const bucket: ReminderItem = { id: 'k', label: 'Paris', kind: 'bucketlist' };
const everyKind: ReminderItem[] = [
    { id: 'd', label: 'Pills', kind: 'daily', hour: 17, minute: 0 },
    { id: 'dn', label: 'Walk', kind: 'daily' },
    weekly,
    { ...weekly, id: 'wf', flexible: true },
    monthly,
    { id: 'q', label: 'Taxes', kind: 'quarterly', ...dated },
    { id: 'y', label: 'Smoke alarm', kind: 'yearly', ...dated },
    { id: 'b', label: 'Pat', kind: 'birthdays', birthYear: 1950, ...dated },
    { id: 'a', label: 'Doctor', kind: 'appointments', ...dated },
    bucket,
];

/** The kind, as a test's name says it. */
function kindName(item: ReminderItem): string {
    if (item.flexible) return 'flexible weekly';
    return item.kind === 'daily' && item.hour === undefined ? 'daily with no time' : item.kind;
}

/** A reminder's fields, whatever order they were saved in. */
function fieldsOf(item: ReminderItem): [string, unknown][] {
    return Object.entries(item).sort(([a], [b]) => a.localeCompare(b));
}

/** The alert the phone holds for this reminder at `now`, with the time it is for. */
function alertOf(item: ReminderItem, now: number): { at: number; dueAt: number | null } {
    const alert = remindersFor([item], now, CLOCK)[0];
    return { at: alert.trigger.at, dueAt: alert.dueAt };
}

const nextDelay = { wordCode: 'delay' as const, stampAt: () => dec(15, 17, 5) };
const laterToday = { wordCode: 'snooze' as const, stampAt: () => dec(14, 18, 5) };

export function runTapTests(): void {
    for (const item of everyKind) {
        test(`Two taps on Done before the tick shows count once: ${kindName(item)}`, () => {
            const shown = rowFireOfItem(item, TAP);
            const first = doneTapped(item, shown, TAP, 'list');
            assert(first !== null, 'the first is taken');
            assert(first!.item.completed === true, 'it is done');
            assertSame(doneTapped(first!.item, shown, AGAIN, 'list'), null, 'the second changes nothing');
        });
    }

    test('Done on a Bucket List line stays, years later, until it is deleted or un-checked', () => {
        const done = doneTapped(bucket, rowFireOfItem(bucket, TAP), TAP, 'list')!.item;
        const later = dec(14, 12, 0, 11, 2031);
        assert(tickShowsNow(done, later), 'the tick still shows');
        assert(clearSpentTicks([done], later)[0] === done, 'and nothing cleans it off');
    });

    test('A tap saved after midnight is the same as one saved when it was tapped', () => {
        // The save failed at 11:55 PM. By the time Try Again saves it, the day
        // has rolled over and written the day down as missed.
        const night = dec(14, 23, 55);
        for (const item of everyKind.filter((one) => one.hour !== undefined)) {
            const rolled: ReminderItem = { ...item, missedDays: [DUE] };
            const { missedDays, ...late } = doneTapped(rolled, DUE, night, 'alert')!.item;
            assertSame(late, doneTapped(item, DUE, night, 'alert')!.item, `${item.id}: Done`);
            assertSame(missedDays ?? [], [], `${item.id}: and it is not missed`);
            assertSame(late.doneAt, night, `${item.id}: at the time it was tapped`);
        }
    });

    test('A second tap on a Weekly leaves next Monday alone', () => {
        const done = doneTapped(weekly, DUE, TAP, 'list')!.item;
        assert(doneOnDate(done, new Date(DUE)), 'this Monday is done');
        assertSame(alertOf(done, AGAIN).at, dec(21, 17), 'next Monday still sounds');
    });

    test('Done moves a Monthly on by one month, and its old alert then does nothing', () => {
        const { dueAt } = alertOf(monthly, dec(14, 16));
        assertSame(dueAt, DUE, 'the alert carries its time');
        const done = doneTapped(monthly, dueAt, TAP, 'alert')!.item;
        assertSame([done.year, done.month, done.day], [2027, 0, 14], 'January 14');
        assertSame(doneTapped(done, dueAt, AGAIN, 'alert'), null, 'nor Done');
        assertSame(skipTapped(done, dueAt, AGAIN, 'alert'), null, 'nor Skip');
        assertSame(pushBackTapped(done, dueAt, nextDelay, AGAIN, 'alert'), null, 'nor a Delay');
    });

    test('An overdue flexible Weekly is done once, and its earlier time is then over', () => {
        const item: ReminderItem = { ...weekly, id: 'wf', flexible: true };
        // The Friday after, the Monday still hanging; then on the next one's due
        // date, before its time, when the old one has given way to it.
        for (const [now, about] of [[dec(18, 9), DUE], [dec(21, 9), dec(21, 17)]]) {
            const shown = rowFireOfItem(item, now);
            assertSame(shown, about, 'the one the row is about');
            const done = doneTapped(item, shown, now, 'list')!.item;
            assertSame(doneTapped(done, shown, now + 1000, 'list'), null, 'the second changes nothing');
            assertSame(doneTapped(done, shown, now + 1000, 'alert'), null, 'nor does its old alert');
            assertSame(alertOf(done, now + 1000).at, now === dec(18, 9) ? dec(25, 17) : dec(28, 17), 'the next is a week from that Done');
        }
    });

    test('After un-checking, the same time can be done again', () => {
        const undone = unchecked(doneTapped(monthly, DUE, TAP, 'list')!.item);
        assertSame(doneTapped(undone, DUE, AGAIN, 'list')?.item.month, 0, 'it moves to January');
    });

    for (const item of everyKind) {
        test(`Un-check puts the reminder back as it was before Done: ${kindName(item)}`, () => {
            const done = doneTapped(item, rowFireOfItem(item, TAP), TAP, 'list')!.item;
            // When Done or a Snooze was last tapped is kept on purpose.
            assertSame(unchecked(done), { ...item, doneOrSnoozedAt: TAP }, 'nothing of the Done is left');
        });
    }

    // Every kind that can be pushed back. A Delay of a Daily runs into its next
    // day, so a Daily is only snoozed.
    for (const item of everyKind.filter((one) => one.kind !== 'appointments' && one.hour !== undefined)) {
        for (const push of item.kind === 'daily' ? [laterToday] : [laterToday, nextDelay]) {
            test(`Un-check brings back a waiting ${push.wordCode}: ${kindName(item)}`, () => {
                const waited = pushBackTapped(item, DUE, push, TAP, 'alert')!;
                const before = alertOf(waited, AGAIN);
                assertSame(before.at, push.stampAt(), 'it waits');
                const done = doneTapped(waited, rowFireOfItem(waited, AGAIN), AGAIN, 'list')!.item;
                assert(!snoozedLineShows(done, AGAIN), 'Done takes it off');
                assert(!remindersFor([done], AGAIN, CLOCK).some((one) => one.trigger.at === before.at), 'and its alert');
                const undone = unchecked(done);
                assertSame(fieldsOf(undone), fieldsOf(waited), 'the reminder is as it was');
                assertSame(alertOf(undone, AGAIN + 1000), before, 'and its alert is set again');
                assert(snoozedLineShows(undone, AGAIN + 1000), 'and the row says so');
            });
        }
    }

    test('A snooze Done took off goes with the tick, and does not come back on a new time', () => {
        const waited = pushBackTapped(weekly, DUE, laterToday, TAP, 'alert')!;
        const done = doneTapped(waited, DUE, AGAIN, 'list')!.item;
        const { doneOrSnoozedAt, ...cleared } = clearSpentTicks([done], dec(18, 9))[0];
        assertSame(doneOrSnoozedAt, AGAIN, 'when Done was last tapped is kept');
        assertSame(cleared, weekly, 'nothing else is left once the tick has run its time');
        // A new time is saved while the tick shows, and then it is un-checked.
        const changed: ReminderItem = { ...done, hour: 20, timeSetAt: AGAIN + 1000 };
        const undone = unchecked(changed);
        assertSame(alertOf(undone, AGAIN + 2000).at, dec(14, 20), 'only the new time sounds');
        assertSame(clearSpentSnoozes([undone], AGAIN + 2000)[0].snoozedUntil, undefined, 'the old snooze is cleared');
    });

    test('Un-check on a reminder changed to a Weekly after its Done leaves its weekday', () => {
        const done = doneTapped(monthly, DUE, TAP, 'list')!.item;
        const changed: ReminderItem = { ...done, kind: 'weekly', day: 2 };
        assertSame(unchecked(changed).day, 2, 'the old day of the month does not come back');
    });

    test('A Done on a listing with no date is taken once', () => {
        const item: ReminderItem = { id: 'n', label: 'Plumber', kind: 'appointments' };
        assertSame(rowFireOfItem(item, TAP), null, 'its row has no time to hand over');
        const first = doneTapped(item, null, TAP, 'list');
        assert(first !== null, 'the first is taken');
        assertSame(doneTapped(first!.item, null, AGAIN, 'list'), null, 'the second changes nothing');
    });

    test('An old alert for a day the reminder was moved off does nothing', () => {
        assertSame(doneTapped({ ...monthly, day: 20 }, DUE, TAP, 'alert'), null, 'the Monthly is on the 20th now');
        assertSame(doneTapped({ ...weekly, day: 3 }, DUE, TAP, 'alert'), null, 'the Weekly is on Wednesday now');
    });

    test('A delayed alert is for the time it was moved from', () => {
        for (const item of [weekly, monthly]) {
            const waited = pushBackTapped(item, DUE, nextDelay, TAP, 'alert')!;
            const alert = alertOf(waited, AGAIN);
            assertSame(alert, { at: dec(15, 17, 5), dueAt: DUE }, `${item.kind}: it speaks on the 15th, for the 14th`);
            assert(doneTapped(waited, alert.dueAt, dec(15, 17, 6), 'alert') !== null, 'its Done is taken');
        }
    });

    test('A time moved off a holiday to the day before is done from its alert', () => {
        // New Year's Day, moved to December 31.
        const item: ReminderItem = { ...monthly, year: 2027, month: 0, day: 1, holidayMove: 'before', holidayIds: ['federal-new-years-day'] };
        const alert = alertOf(item, dec(31, 9));
        assertSame(alert.at, dec(31, 17), 'it speaks on December 31');
        const done = doneTapped(item, alert.dueAt, alert.at + 60000, 'alert')!.item;
        assertSame([done.year, done.month, done.day], [2027, 1, 1], 'February 1');
        assertSame(doneTapped(done, alert.dueAt, alert.at + 61000, 'alert'), null, 'once');
    });

    test('The next month\'s alert is for its own day, after a miss or a Skip, and Done moves past both', () => {
        const january = dec(14, 17, 0, 0, 2027);
        const items: ReminderItem[] = [{ ...monthly, missedDays: [dec(14)] }, { ...monthly, skippedCycleStamp: DUE, skippedAt: TAP }];
        for (const item of items) {
            const alert = alertOf(item, dec(20));
            assertSame(alert, { at: january, dueAt: january }, 'January 14');
            const done = doneTapped(item, alert.dueAt, january + 60000, 'alert')!;
            assertSame(done.fire, january, 'its Done marks January');
            assertSame([done.item.year, done.item.month, done.item.day], [2027, 1, 14], 'February 14');
        }
    });

    test('After a Done, the next one is not taken for done while the tick shows', () => {
        // Each is done on its day; the next falls earlier in its month than the saved day, or in a shorter month.
        const cases: [string, Partial<ReminderItem>, number][] = [
            ['the 31st, then February 28', { year: 2027, month: 0, day: 31 }, dec(28, 17, 0, 1, 2027)],
            ['the 3rd Monday, December 21 then January 18', { day: 21, weekdayOrdinal: 3, ordinalWeekday: 1 }, dec(18, 17, 0, 0, 2027)],
            ['the 1st, then New Year\'s Day moved to December 31', { day: 1, holidayMove: 'before', holidayIds: ['federal-new-years-day'] }, dec(31, 17)],
        ];
        for (const [name, changes, next] of cases) {
            const item: ReminderItem = { ...monthly, ...changes };
            const due = rowFireOfItem(item, dec(1, 8));
            const tapped = due! + 60000;
            const done = doneTapped(item, due, tapped, 'list')!.item;
            assertSame(alertOf(done, tapped), { at: next, dueAt: next }, `${name}: its alert is set`);
            assertSame(rowFireOfItem(done, tapped), next, `${name}: its row is about it`);
            assertSame(doneTapped(done, due, tapped + 1000, 'list'), null, `${name}: the one done stays done`);
        }
    });

    // Each dated reminder, made on every day of a year, with none, one or two of
    // its times left undone before the one that is done.
    const datedCases: [string, Partial<ReminderItem>][] = [
        ['Monthly', { kind: 'monthly' }],
        ['2nd Thursday', { kind: 'monthly', weekdayOrdinal: 2, ordinalWeekday: 4 }],
        ['last Monday', { kind: 'monthly', weekdayOrdinal: -1, ordinalWeekday: 1 }],
        ['Wednesday after the 6th', { kind: 'monthly', afterWeekday: 3, afterDayCount: 6 }],
        ['Monthly, day before New Year\'s Day', { kind: 'monthly', holidayMove: 'before', holidayIds: ['federal-new-years-day'] }],
        ['Monthly, day after New Year\'s Day', { kind: 'monthly', holidayMove: 'after', holidayIds: ['federal-new-years-day'] }],
        ['Quarterly', { kind: 'quarterly' }],
        ['Every 30 days', { kind: 'quarterly', intervalDays: 30 }],
        ['Yearly, day before New Year\'s Day', { kind: 'yearly', holidayMove: 'before', holidayIds: ['federal-new-years-day'] }],
        ['Birthday', { kind: 'birthdays', birthYear: 1950 }],
    ];
    for (const [name, changes] of datedCases) {
        for (const tap of ['alert', 'list'] as const) {
            test(`Done is never ignored, whatever day it was made: ${name}, from the ${tap}`, () => {
                for (let made = 1; made <= 366; made += 1) {
                    const start = new Date(2027, 0, made);
                    let item: ReminderItem = {
                        id: 'x', label: 'x', kind: 'monthly',
                        year: start.getFullYear(), month: start.getMonth(), day: start.getDate(), hour: 17, minute: 0, ...changes,
                    };
                    const said = `made ${start.toDateString()}`;
                    const shaped = translateReminderItem(item);
                    let fire = fireAfter(shaped, start.getTime() - 1)!;
                    for (let undone = 0; undone < made % 3; undone += 1) fire = fireAfter(shaped, fire)!;
                    // Done on this one, and on each of the two after it.
                    for (let round = 0; round < 3; round += 1) {
                        const next = fireAfter(shaped, fire)!;
                        const tapped = fire + 300000;
                        const shown = tap === 'alert' ? alertFireOfItem(item, fire) : rowFireOfItem(item, tapped);
                        assertSame(shown, fire, `${said}: the tap is for the one that came`);
                        const done = doneTapped(item, shown, tapped, tap)!.item;
                        assert(tickShowsNow(done, tapped), `${said}: the tick shows`);
                        assert(onDailyToday(done, tapped), `${said}: it stays on Daily that day`);
                        assertSame(doneTapped(done, shown, tapped + 1000, tap), null, `${said}: a second tap changes nothing`);
                        assertSame(missablesDueOnDays([done], [new Date(fire)]).length, 0, `${said}: it is not called missed`);
                        assertSame(fireAfter(translateReminderItem(done), tapped), next, `${said}: the next one still comes`);
                        item = done;
                        fire = next;
                    }
                }
            });
        }
    }

    test('A row\'s Done ahead of a weekday Monthly marks its first one, not one from before it was made', () => {
        // Made November 28, after that month's second Thursday.
        const item: ReminderItem = { ...monthly, month: 10, day: 28, weekdayOrdinal: 2, ordinalWeekday: 4 };
        const shown = rowFireOfItem(item, dec(30, 9, 0, 10));
        assertSame(shown, dec(10, 17), 'December 10');
        const done = doneTapped(item, shown, dec(30, 9, 0, 10), 'list')!.item;
        assertSame([done.year, done.month, done.day], [2027, 0, 14], 'January 14');
        assertSame(remindersFor([done], dec(1, 9), CLOCK).length, 0, 'December 10 stays quiet');
    });

    test('Done on an old alert of a dated reminder marks that one, and the newer one stays', () => {
        const item: ReminderItem = { ...monthly, month: 10, snoozedUntil: dec(15, 17), doneOrSnoozedAt: TAP, leftCycleStamp: DUE };
        const old = dec(14, 17, 0, 10);
        const done = doneTapped(item, old, AGAIN, 'alert')!.item;
        assertSame([done.year, done.month, done.day], [2026, 11, 14], 'the date is December\'s');
        assert(!done.completed, 'no tick goes on the newer one');
        assertSame(done.snoozedUntil, dec(15, 17), 'and its snooze stands');
        assertSame(doneTapped(done, old, AGAIN + 1000, 'alert'), null, 'the old one is done');
        assert(doneTapped(done, DUE, AGAIN + 1000, 'list') !== null, 'the newer one can still be done');
    });

    test('A dated reminder left alone for years still has its next alert', () => {
        for (const changes of [{}, { weekdayOrdinal: 2, ordinalWeekday: 4 }, { intervalDays: 30, kind: 'quarterly' as const }]) {
            const item: ReminderItem = { ...monthly, year: 2006, ...changes };
            assertSame(remindersFor([item], dec(1), CLOCK).length, 1, `${item.kind} from twenty years back`);
        }
    });

    test('A Monthly with no time is at noon, as Done reads it', () => {
        const { hour: _h, minute: _m, ...noTime } = monthly;
        void _h; void _m;
        assertSame(rowFireOfItem(noTime, dec(1)), dec(14, 12), 'noon on December 14');
    });

    test('After a Skip, the row\'s Done is for the skipped time, once, and the skipped alert\'s is not taken', () => {
        for (const item of everyKind.filter((one) => one.kind !== 'appointments' && one.hour !== undefined)) {
            const skipped: ReminderItem = { ...item, skippedCycleStamp: DUE, skippedAt: TAP };
            const shown = rowFireOfItem(skipped, TAP);
            assertSame(shown, DUE, `${item.id}: the row is about the skipped one`);
            const done = doneTapped(skipped, shown, TAP, 'list')!.item;
            assert(doneOnDate(done, new Date(DUE)), `${item.id}: Done takes Skip's place`);
            assertSame(doneTapped(done, shown, AGAIN, 'list'), null, `${item.id}: once`);
            assertSame(doneTapped(skipped, DUE, TAP, 'alert'), null, `${item.id}: its alert is over`);
        }
    });

    test('A Weekly done after a Skip still has next week\'s alert, and from the next day its Done is ahead', () => {
        for (const item of everyKind.filter((one) => one.kind === 'weekly')) {
            const skipped: ReminderItem = { ...item, skippedCycleStamp: DUE, skippedAt: TAP };
            const done = doneTapped(skipped, rowFireOfItem(skipped, TAP), TAP, 'list')!.item;
            assertSame(alertOf(done, AGAIN), { at: dec(21, 17), dueAt: dec(21, 17) }, `${item.id}: next Monday sounds`);
            assert(doneTapped(done, dec(21, 17), dec(21, 17, 5), 'alert') !== null, `${item.id}: and its Done is taken`);
            assertSame(rowFireOfItem(skipped, dec(15, 9)), dec(21, 17), `${item.id}: on Tuesday the row is about next Monday`);
        }
    });

    test('A missed line\'s Done counts once, and takes back the miss', () => {
        const item: ReminderItem = { ...weekly, missedDays: [dec(14)] };
        const first = doneTapped(item, dec(14), dec(15, 9), 'list')!;
        assertSame(first.fire, DUE, 'it is for that Monday');
        assertSame(first.item.missedDays, undefined, 'it is not missed');
        assertSame(doneTapped(first.item, dec(14), dec(15, 9, 1), 'list'), null, 'the second changes nothing');
    });

    test('Two taps on Skip count once, and the next one stays', () => {
        const live = alertFireOfItem(weekly, TAP);
        const skipped = skipTapped(weekly, live, TAP, 'list')!.item;
        assert(skippedOnDate(skipped, new Date(DUE)), 'this Monday is skipped');
        assertSame(skipTapped(skipped, live, AGAIN, 'list'), null, 'the second changes nothing');
        assertSame(alertOf(skipped, AGAIN).at, dec(21, 17), 'next Monday still sounds');
    });

    test('Skip saves the set time, so a holiday date changed after it moves the skipped time too', () => {
        // Rent on the 8th of each month, the day before a ticked Start of
        // Ramadan, whose date the person types on the Holidays page.
        const rent: ReminderItem = {
            id: 'r', label: 'Rent', kind: 'monthly', year: 2027, month: 1, day: 8, hour: 9, minute: 0,
            holidayMove: 'before', holidayIds: ['ramadan'],
        };
        const feb = (day: number, hour = 12, minute = 0) => dec(day, hour, minute, 1, 2027);
        setEnteredHolidayDates([{ holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 }]);
        try {
            assertSame(alertFireOfItem(rent, feb(7, 9, 5)), feb(7, 9), 'the 8th is Ramadan, so it sounds on the 7th');
            const skipped = skipTapped(rent, feb(7, 9), feb(7, 9, 5), 'alert')!.item;
            assertSame(skipped.skippedCycleStamp, feb(8, 9), 'Skip saves the 8th, before the holiday move');
            assertSame(skipped.skippedAt, feb(7, 9, 5), 'and when it was tapped');
            assert(skippedOnDate(skipped, new Date(feb(7))), 'the 7th is skipped');

            // The date typed again: Ramadan starts on the 9th, so Rent is back on the 8th.
            setEnteredHolidayDates([{ holidayIdText: 'ramadan', year: 2027, month: 1, day: 9 }]);
            assert(skippedOnDate(skipped, new Date(feb(8))), 'the skipped time moved with the holiday date');
            assertSame(alertOf(skipped, feb(7, 10)).at, dec(8, 9, 0, 2, 2027), 'the next to sound is March 8');

            // The Holidays choice changed on its Edit page after the Skip: Day
            // after now, the 9th. A change to Holidays starts the schedule
            // again, so the Skip belongs to the old one (Patrick).
            setEnteredHolidayDates([{ holidayIdText: 'ramadan', year: 2027, month: 1, day: 8 }]);
            const values = optionValuesFromItem(skipped);
            const changed = assembleFormItem({
                existing: skipped, id: 'r', name: 'Rent', editKind: 'monthly',
                pendingDay: 0, pendingTime: { hour: 9, minute: 0 }, pendingDate: new Date(feb(8, 9)), timeSet: true,
                reminders: [], quarterlyStep: 'none', note: '', nowMs: feb(7, 11),
                optionValues: { ...values, holidays: withHolidayChange(values.holidays, { dayAfter: true }) },
            });
            assertSame([changed.holidayMove, changed.timeSetAt], ['after', feb(7, 11)], 'Save starts the schedule again');
            assert(!skippedOnDate(changed, new Date(feb(9))), 'a Skip tapped before the change does not count');
            assertSame(alertOf(changed, feb(7, 12)).at, feb(9, 9), 'the 9th sounds');
        } finally {
            setEnteredHolidayDates([]);
        }
    });

    test('Skip on an old alert takes back that miss only, and the newer one stays as it was', () => {
        // Yesterday's alert, or last Monday's, after the newer one has come.
        const daily = everyKind[0];
        for (const [item, old] of [[daily, dec(13, 17)], [weekly, dec(7, 17)]] as const) {
            const missed: ReminderItem = { ...item, missedDays: [old] };
            const skipped = skipTapped(missed, DUE, TAP, 'alert')!.item;
            const afterSkip = skipTapped(skipped, old, AGAIN, 'alert')!;
            assertSame(afterSkip.fire, old, `${item.kind}: the Skip is for the old one`);
            assert(skippedOnDate(afterSkip.item, new Date(DUE)), `${item.kind}: the newer one is still skipped`);
            assertSame(missablesDueOnDays([afterSkip.item], [new Date(DUE)]).length, 0, `${item.kind}: and not called missed`);
            assertSame(afterSkip.item.missedDays, undefined, `${item.kind}: the old one is not missed any more`);

            const waited = pushBackTapped(missed, DUE, laterToday, TAP, 'alert')!;
            const afterWait = skipTapped(waited, old, AGAIN, 'alert')!.item;
            assertSame(alertOf(afterWait, AGAIN).at, laterToday.stampAt(), `${item.kind}: the newer one's snooze still sounds`);
        }
    });

    test('Snooze or Delay on an old alert, once the newer one has come, changes nothing', () => {
        const oldDates: Partial<Record<ReminderItem['kind'], Partial<ReminderItem>>> = {
            monthly: { month: 10 }, quarterly: { month: 8 }, yearly: { year: 2025 }, birthdays: { year: 2025 },
        };
        const oldTimes: Partial<Record<ReminderItem['kind'], number>> = {
            daily: dec(13, 17), weekly: dec(7, 17), monthly: dec(14, 17, 0, 10), quarterly: dec(14, 17, 0, 8),
            yearly: dec(14, 17, 0, 11, 2025), birthdays: dec(14, 17, 0, 11, 2025),
        };
        for (const one of everyKind.filter((each) => each.kind !== 'appointments' && each.hour !== undefined)) {
            const item: ReminderItem = { ...one, ...oldDates[one.kind] };
            const old = oldTimes[one.kind]!;
            assertSame(alertFireOfItem(item, TAP), DUE, `${item.id}: the newer one has come`);
            for (const push of [laterToday, nextDelay]) {
                assertSame(pushBackTapped(item, old, push, TAP, 'alert'), null, `${item.id}: the ${push.wordCode} is not taken`);
            }
            assert(pushBackTapped(item, DUE, laterToday, TAP, 'alert') !== null, `${item.id}: the newer one's own is`);
        }
    });

    test('A Snooze pop-up left open after a Done does nothing', () => {
        const live = alertFireOfItem(monthly, TAP);
        const done = doneTapped(monthly, DUE, TAP, 'list')!.item;
        assertSame(skipTapped(done, live, AGAIN, 'list'), null, 'its Skip');
        assertSame(pushBackTapped(done, live, nextDelay, AGAIN, 'list'), null, 'its Delay');
    });
}
