// Tests for Un-check after its day (`uncheckTapped` in modules/taps.ts).
//
// A time un-checked after its day went by is listed as missed and treated as
// any miss, by ruling. The morning roll passed that day as done, so Un-check
// asks the roll's own question of the days that went by.

import { withTapsReplayed, type ItemLine } from '../../modules/app-log.ts';
import { WHEN_MISSED_ANSWERS } from '../../modules/options/when-missed/meaning.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { doneTapped, pushBackTapped, skipTapped, uncheckTapped } from '../../modules/taps.ts';
import { dayKeyOf } from '../../constants/dates.ts';
import { clearSpentMisses, clearSpentSnoozes, clearSpentTicks } from '../dailyreset.ts';
import { missablesDueOnDays, unprocessedDays } from '../miss-candidates.ts';
import {
    alertInFront,
    liveMissedDay,
    missedDaysShowing,
    rowFireOfItem,
    tickShowsNow,
    withMissedDays,
} from '../shown-on-date.ts';
import { fieldsOf } from './helpers.ts';
import { assert, assertSame, test } from './runner.ts';

// A moment in December 2026, or the month given, counted from 0. December 14
// 2026 is a Monday. With no hour it is noon, as a missed day is saved.
function dec(day: number, hour = 12, minute = 0, month = 11, year = 2026): number {
    return new Date(year, month, day, hour, minute, 0, 0).getTime();
}

const SET = { timeSetAt: dec(1, 9, 0, 9) };
const weekly: ReminderItem = { id: 'w', label: 'Trash', kind: 'weekly', day: 1, hour: 17, minute: 0, ...SET };
const onThe14th = { year: 2026, month: 11, day: 14, hour: 17, minute: 0 };
const monthly: ReminderItem = { id: 'm', label: 'Filter', kind: 'monthly', ...onThe14th, ...SET };

/** The answers to "If it is missed" that keep a missed line the days after. */
const HOLDS_A_LINE = ['holdUntilDeleted', 'holdUntilNext', 'holdAWhile'];

/**
 * The reminder as the morning roll and the clean-up leave it at `now`, the
 * list last rolled on the day of `lastRolled`: the scheduler's own steps.
 */
function openedAt(item: ReminderItem, lastRolled: number, now: number): ReminderItem {
    const days = unprocessedDays(dayKeyOf(lastRolled), new Date(now));
    const missed = missablesDueOnDays([item], days).flatMap((one) => one.missedDays);
    const rolled = clearSpentMisses([withMissedDays(item, missed)], now);
    return clearSpentMisses(clearSpentTicks(clearSpentSnoozes(rolled, now), now), now)[0];
}

/** Done from the row at `now`. */
function doneOnRow(item: ReminderItem, now: number): ReminderItem {
    return doneTapped(item, rowFireOfItem(item, now), now, 'list')!.item;
}

export function runUncheckMissTests(): void {
    for (const whenMissed of [...WHEN_MISSED_ANSWERS, undefined]) {
        const answer = whenMissed ?? 'nothing chosen';
        const held = whenMissed !== undefined && HOLDS_A_LINE.includes(whenMissed);

        test(`A Weekly done on its day and un-checked two days later is listed as missed: ${answer}`, () => {
            const item: ReminderItem = { ...weekly, ...(whenMissed === undefined ? {} : { whenMissed }) };
            const done = openedAt(openedAt(doneOnRow(item, dec(14, 17, 5)), dec(14), dec(15, 8)), dec(15), dec(16, 8));
            assert(tickShowsNow(done, dec(16, 9)), 'the tick still shows on Wednesday');
            assertSame(done.missedDays, undefined, 'and Monday was passed as done');
            const undone = uncheckTapped(done, dec(16, 9));
            assertSame(undone.missedDays, [dec(14)], 'Monday is listed');
            assertSame(undone.item, held ? { ...item, missedDays: [dec(14)] } : item, 'on the record where its line shows, with nothing of the Done left');
            const now = dec(16, 9, 1);
            assertSame(missedDaysShowing(undone.item, now), held ? [dec(14)] : [], 'its line shows as its answer says');
            assertSame(liveMissedDay(undone.item, now), held ? dec(14) : null, 'with its Done on the line');
            assertSame(alertInFront(undone.item, now, 'list') !== null, held, 'and its Delay');
            assertSame(rowFireOfItem(undone.item, now), dec(21, 17), 'and the row waits for next Monday');
            const thursday = openedAt(undone.item, dec(16), dec(17, 8));
            assertSame(thursday.missedDays, held ? [dec(14)] : undefined, 'the next morning leaves it so');
        });

        test(`A Monthly missed, done late and then un-checked has its missed line again: ${answer}`, () => {
            const item: ReminderItem = { ...monthly, ...(whenMissed === undefined ? {} : { whenMissed }) };
            const missed = openedAt(item, dec(14), dec(15, 8));
            assertSame(missedDaysShowing(missed, dec(15, 8)), held ? [dec(14)] : [], 'missed on the 15th');
            const done = openedAt(doneOnRow(missed, dec(16, 9)), dec(15), dec(17, 8));
            assertSame([done.month, done.missedDays], [0, undefined], 'done late: January, and not missed');
            const undone = uncheckTapped(done, dec(17, 9));
            assertSame(undone.missedDays, [dec(14)], 'the 14th is listed');
            assertSame([undone.item.year, undone.item.month, undone.item.day], [2026, 11, 14], 'and its date is back');
            const now = dec(17, 9, 1);
            assertSame(missedDaysShowing(undone.item, now), held ? [dec(14)] : [], 'its line shows as its answer says');
            assertSame(liveMissedDay(undone.item, now), held ? dec(14) : null, 'with its buttons');
        });
    }

    test('Un-check on the same day lists nothing, and the next morning decides', () => {
        const item: ReminderItem = { ...weekly, whenMissed: 'holdUntilDeleted' };
        const undone = uncheckTapped(doneOnRow(item, dec(14, 17, 5)), dec(14, 18));
        assertSame(undone, { item, missedDays: [] }, 'as it was before Done, with nothing listed');
        assertSame(openedAt(undone.item, dec(14), dec(15, 8)).missedDays, [dec(14)], 'the roll calls it missed on Tuesday');
    });

    test('A Done ahead of time un-checked before its day lists nothing, and after its day lists it', () => {
        const item: ReminderItem = { ...weekly, whenMissed: 'holdUntilDeleted' };
        const ahead = doneTapped(item, dec(14, 17), dec(12, 10), 'list')!.item;
        assertSame(uncheckTapped(ahead, dec(13, 10)), { item, missedDays: [] }, 'on Sunday its day has not come');
        const passed = openedAt(ahead, dec(12), dec(15, 8));
        assertSame(passed.missedDays, undefined, 'Monday went by as done');
        assertSame(uncheckTapped(passed, dec(15, 9)).missedDays, [dec(14)], 'on Tuesday it is listed');
    });

    for (const kind of ['monthly', 'quarterly', 'yearly', 'birthdays'] as const) {
        test(`Un-checked after its day, the date comes back and the day is listed: ${kind}`, () => {
            const item: ReminderItem = {
                id: kind, label: 'Dated', kind, ...onThe14th, ...SET, whenMissed: 'holdUntilDeleted',
                ...(kind === 'birthdays' ? { birthYear: 1950 } : {}),
            };
            const done = openedAt(doneOnRow(item, dec(14, 17, 5)), dec(14), dec(16, 8));
            assert(tickShowsNow(done, dec(16, 9)), 'the tick still shows');
            const undone = uncheckTapped(done, dec(16, 9));
            assertSame(undone.item, { ...item, missedDays: [dec(14)] }, 'as it was before Done, and missed on the 14th');
            assertSame(liveMissedDay(undone.item, dec(16, 9, 1)), dec(14), 'its line has its Done');
            assertSame(rowFireOfItem(undone.item, dec(16, 9, 1)), dec(14, 17), 'and the row is the 14th\'s again');
        });
    }

    test('An Appointment un-checked after its day is listed, as a missed Appointment is', () => {
        const item: ReminderItem = { id: 'a', label: 'Doctor', kind: 'appointments', ...onThe14th, ...SET };
        const done = openedAt(doneOnRow(item, dec(14, 17, 5)), dec(14), dec(16, 8));
        const undone = uncheckTapped(done, dec(16, 9));
        assertSame(undone.missedDays, [dec(14)], 'the 14th is listed');
        assertSame(missedDaysShowing(undone.item, dec(16, 9, 1)), [dec(14)], 'its line shows');
        assertSame(liveMissedDay(undone.item, dec(16, 9, 1)), null, 'with no buttons');
    });

    test('One delayed to the next day and done there is listed on the day it was moved to', () => {
        const item: ReminderItem = { ...monthly, whenMissed: 'holdUntilDeleted' };
        const delay = { wordCode: 'delay' as const, stampAt: () => dec(15, 17, 5) };
        const waited = pushBackTapped(item, dec(14, 17), delay, dec(14, 17, 5), 'alert')!;
        const done = openedAt(doneOnRow(openedAt(waited, dec(14), dec(15, 8)), dec(15, 18)), dec(15), dec(17, 8));
        const undone = uncheckTapped(done, dec(17, 9));
        assertSame(undone.missedDays, [dec(15)], 'the 15th, not the 14th it left');
        assertSame(fieldsOf(undone.item), fieldsOf({ ...waited, missedDays: [dec(15)] }), 'and its Delay is back, with its own tap time');
    });

    test('A Skip under the Done covers its time again, so nothing is listed', () => {
        const skipped = skipTapped(weekly, dec(14, 17), dec(14, 17, 2), 'alert')!.item;
        const done = openedAt(doneTapped(skipped, dec(14, 17), dec(14, 17, 5), 'list')!.item, dec(14), dec(16, 8));
        assertSame(uncheckTapped(done, dec(16, 9)), { item: skipped, missedDays: [] }, 'skipped, as before the Done');
    });

    test('A new time saved while the tick shows is a new schedule, so nothing is listed', () => {
        const done = openedAt(doneOnRow({ ...monthly, whenMissed: 'holdUntilDeleted' }, dec(14, 17, 5)), dec(14), dec(16, 8));
        const changed: ReminderItem = { ...done, hour: 9, timeSetAt: dec(16, 9) };
        assertSame(uncheckTapped(changed, dec(16, 10)).missedDays, [], 'the old time never spoke on this schedule');
    });

    test('A flexible Weekly done late and un-checked is back on its day, and that day is listed', () => {
        const item: ReminderItem = { ...weekly, id: 'wf', flexible: true, whenMissed: 'holdUntilDeleted' };
        const missed = openedAt(openedAt(item, dec(14), dec(15, 8)), dec(15), dec(16, 8));
        const done = doneTapped(missed, liveMissedDay(missed, dec(16, 10)), dec(16, 10), 'list')!.item;
        assertSame(rowFireOfItem(done, dec(16, 10, 1)), dec(23, 17), 'done on Wednesday, the next is a week from then');
        const undone = uncheckTapped(openedAt(done, dec(16), dec(18, 8)), dec(18, 9));
        assertSame(undone.item, missed, 'as it was before the Done, missed on Monday');
        assertSame(rowFireOfItem(undone.item, dec(18, 9, 1)), dec(14, 17), 'and Monday\'s is the one hanging');
    });

    test('A missed line Done let go does not come back, whenever it is un-checked', () => {
        const item: ReminderItem = { ...weekly, whenMissed: 'holdUntilNext' };
        const before = openedAt(openedAt(item, dec(7), dec(8, 8)), dec(8), dec(14, 8));
        assertSame(missedDaysShowing(before, dec(14, 8)), [dec(7)], 'last Monday\'s line is held beside the new one');
        const done = doneOnRow(before, dec(14, 17, 5));
        assertSame(missedDaysShowing(done, dec(14, 17, 6)), [], 'Done on the new one lets it go');
        const atOnce = uncheckTapped(done, dec(14, 17, 7));
        assertSame(atOnce, { item, missedDays: [] }, 'un-checked at once: the old line is gone, and today is not missed');
        const later = uncheckTapped(openedAt(done, dec(14), dec(16, 8)), dec(16, 9));
        assertSame(later.item, { ...item, missedDays: [dec(14)] }, 'un-checked on Wednesday: only this Monday is listed');
    });

    test('A listing with no time, and one with no day, is never listed', () => {
        const walk: ReminderItem = { id: 'dn', label: 'Walk', kind: 'daily' };
        const paris: ReminderItem = { id: 'k', label: 'Paris', kind: 'bucketlist' };
        for (const item of [walk, paris]) {
            const done = doneOnRow(item, dec(14, 17, 5));
            assertSame(uncheckTapped(done, dec(14, 12, 0, 11, 2031)), { item, missedDays: [] }, item.kind);
        }
    });

    test('Replace\'s put-back takes a Done back and lists no miss', () => {
        const item: ReminderItem = { ...weekly, whenMissed: 'holdUntilDeleted' };
        const line = (what: 'done' | 'uncheck', at: number): ItemLine =>
            ({ at, id: item.id, kind: item.kind, name: item.label, what, from: 'page', ...(what === 'done' ? { due: dec(14, 17) } : {}) });
        const replayed = withTapsReplayed([item], [line('done', dec(14, 17, 5)), line('uncheck', dec(16, 9))]);
        assertSame(replayed, [item], 'not done, and no miss claimed for the days since the backup');
    });
}
