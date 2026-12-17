// The decision tree's check.
//
// It runs every possible word through the tree, one block per kind, and
// makes sure each reaches a whole answer. Words that cannot happen are
// counted by their reason, so they are seen.
//
// In the full run it prints a short table: one line per kind, and the
// impossible words by reason. Run on its own with --table, it prints every
// possible word and its answer:
//
//     node --experimental-strip-types scheduler/tests/tree.test.ts --table
//
// The kind rows below are taken from the design. Stage one reads the same
// facts from the translator's table; the checks in wait.test.ts and
// miss-candidates.test.ts run the real saved items through it.

import { assert, report, test } from './runner.ts';
import {
    decide,
    type ControlWord,
    type DayFacts,
    type DayPlace,
    type HowLong,
    type MissedLineFacts,
    type MomentFacts,
    type ReminderFacts,
    type ReminderFactsFields,
    type TreeAnswer,
    type WhenMissed,
} from '../tree.ts';
import type { ReminderKind } from '../../modules/reminder-types.ts';
import { alertInFront, skippedOnDate } from '../shown-on-date.ts';

// ---------------------------------------------------------------------------
// Words that cannot happen
// ---------------------------------------------------------------------------
// Stage one never writes these. The check lists them so they are seen; they
// are the check's own, and the app never asks them.

/** Why the reminder's facts cannot happen, or null. Its If it is missed
 *  lines follow where that option is offered: on a reminder that repeats and
 *  has a time. */
function reminderImpossible(r: ReminderFacts): string | null {
    if (r.canBeDelayed && !r.canBeSnoozed) return 'a Delay is one of the ways it is pushed back';
    if (r.whenMissed === 'unanswered') return null;
    if (!r.repeats) return 'only a reminder that repeats is asked if it is missed';
    if (!r.hasTime) return 'a reminder with no time is not asked if it is missed';
    return null;
}

/** Why the day's facts cannot happen for this reminder, or null. */
function dayImpossible(r: ReminderFacts, d: DayFacts): string | null {
    const snoozed = d.snoozedToThisDay || d.snoozedAwayFromThisDay;
    if (r.hasNoDay && (d.fallsOnThisDay || snoozed)) return 'it has no day';
    if (d.snoozedToThisDay && d.snoozedAwayFromThisDay) return 'a snooze that stays on this day has not left it';
    if (snoozed && !r.canBeSnoozed) return 'it cannot be snoozed';
    if (snoozed && !r.hasTime) return 'with no time there is no alert to snooze';
    if (d.doneCoversThisDay && d.skipCoversThisDay) return "Done takes Skip's place";
    if ((d.doneTappedToday || d.doneWhileOnDaily) && !d.doneCoversThisDay) return 'when Done was tapped needs a Done';
    if (d.place !== 'past' && (d.pastAtMostThreeDays || d.pastAtMostAWeek || d.nextOneHasComeDue)) {
        return 'only a past day can be days past';
    }
    if (d.place !== 'past' && (d.missedOnRecord || d.doneOrSnoozedSince)) {
        return 'only a past day is missed, or acted on since';
    }
    if (d.goneByWhenSaved && (d.place !== 'past' || !d.fallsOnThisDay)) {
        return 'only a past day of its own had gone by when it was saved';
    }
    if (d.goneByWhenSaved && d.snoozedToThisDay) return 'a snooze to this day spoke on it';
    if (d.missedOnRecord && !r.hasTime) return 'only a reminder with a time is missed';
    if (d.pastAtMostThreeDays && !d.pastAtMostAWeek) return 'three days past is within a week';
    if (d.nextOneHasComeDue && !r.repeats) return 'it does not repeat';
    if (!d.nearEnoughToAlert && (!r.waitsUntilNear || d.place !== 'ahead')) {
        return 'only a day ahead, on a kind that waits, can be not yet near';
    }
    return null;
}

/** Why the moment's facts cannot happen for this reminder, or null. */
function momentImpossible(r: ReminderFacts, m: MomentFacts): string | null {
    if ((m.alertHasCome || m.snoozeWaiting) && !r.hasTime) return 'with no time there is no alert';
    if (m.snoozeWaiting && !r.canBeSnoozed) return 'it cannot be snoozed';
    if (m.snoozeWaiting && !m.alertHasCome) return 'a snooze waits only after its alert came';
    if (m.earlyReminderUnanswered && !r.hasTime) return 'with no time there is no alert';
    if (m.earlyReminderUnanswered && m.snoozeWaiting) return 'an early reminder comes before its day, when no snooze waits';
    return null;
}

// ---------------------------------------------------------------------------
// The kinds, from the design
// ---------------------------------------------------------------------------

interface KindRow {
    kind: ReminderKind;
    name: string;
    repeats: boolean;
    // Its choices include a Delay, by days (Patrick).
    canBeDelayed: boolean;
    livesOnDaily: boolean;
    tickLasts: HowLong;
    missedLine: MissedLineFacts;
}

const KINDS: KindRow[] = [
    {
        kind: 'daily', name: 'Daily', repeats: true, canBeDelayed: false, livesOnDaily: true,
        tickLasts: 'thatDay', missedLine: { hasNoDay: false, missedLineLasts: 'threeDaysPastTheNext' },
    },
    {
        kind: 'weekly', name: 'Weekly', repeats: true, canBeDelayed: true, livesOnDaily: false,
        tickLasts: 'threeDays', missedLine: { hasNoDay: false, missedLineLasts: 'threeDays' },
    },
    {
        kind: 'monthly', name: 'Monthly', repeats: true, canBeDelayed: true, livesOnDaily: false,
        tickLasts: 'aWeek', missedLine: { hasNoDay: false, missedLineLasts: 'aWeek' },
    },
    {
        kind: 'quarterly', name: 'Quarterly', repeats: true, canBeDelayed: true, livesOnDaily: false,
        tickLasts: 'aWeek', missedLine: { hasNoDay: false, missedLineLasts: 'aWeek' },
    },
    {
        kind: 'yearly', name: 'Yearly', repeats: true, canBeDelayed: true, livesOnDaily: false,
        tickLasts: 'aWeek', missedLine: { hasNoDay: false, missedLineLasts: 'aWeek' },
    },
    {
        kind: 'appointments', name: 'Appointments', repeats: false, canBeDelayed: false, livesOnDaily: false,
        tickLasts: 'untilDeleted', missedLine: { hasNoDay: false, missedLineLasts: 'untilDealtWith' },
    },
    {
        kind: 'birthdays', name: 'Birthdays', repeats: true, canBeDelayed: false, livesOnDaily: false,
        tickLasts: 'aWeek', missedLine: { hasNoDay: false, missedLineLasts: 'aWeek' },
    },
    {
        kind: 'bucketlist', name: 'Bucket List', repeats: false, canBeDelayed: false, livesOnDaily: false,
        tickLasts: 'untilDeleted', missedLine: { hasNoDay: true },
    },
];

const YES_NO = [false, true];
const WHEN_MISSED: WhenMissed[] = ['unanswered', 'holdUntilDeleted', 'holdUntilNext', 'drop'];
const PLACES: DayPlace[] = ['past', 'today', 'ahead'];

const DAY_FIELDS = [
    'fallsOnThisDay',
    'snoozedToThisDay',
    'snoozedAwayFromThisDay',
    'doneCoversThisDay',
    'doneTappedToday',
    'doneWhileOnDaily',
    'skipCoversThisDay',
    'goneByWhenSaved',
    'pastAtMostThreeDays',
    'pastAtMostAWeek',
    'nextOneHasComeDue',
    'missedOnRecord',
    'doneOrSnoozedSince',
    'nearEnoughToAlert',
] as const;

// Every moment word, in the order the Snooze column prints them.
const MOMENTS: MomentFacts[] = [];
for (const alertHasCome of YES_NO) {
    for (const snoozeWaiting of YES_NO) {
        for (const earlyReminderUnanswered of YES_NO) {
            MOMENTS.push({ alertHasCome, snoozeWaiting, earlyReminderUnanswered });
        }
    }
}

const ANSWER_FIELDS: (keyof TreeAnswer)[] = [
    'belongsOnDaily',
    'showsOnDaily',
    'setsUsualAlert',
    'setsSnoozeAlert',
    'calledMissed',
    'hasSnoozeButton',
    'takesSnooze',
    'showsSnoozedLine',
    'carriesNotDoneWarning',
    'showsComingUpLine',
    'tickShows',
];

// ---------------------------------------------------------------------------
// The walk
// ---------------------------------------------------------------------------

interface KindTally {
    name: string;
    words: number;
    possible: number;
    impossible: number;
    yes: Record<keyof TreeAnswer, number>;
}

interface WalkResult {
    tallies: KindTally[];
    reasons: Map<string, number>;
    problems: string[];
    rows: string[];
}

function yn(b: boolean): string {
    return b ? 'Y' : '.';
}

function walk(wantRows: boolean): WalkResult {
    const reasons = new Map<string, number>();
    const problems: string[] = [];
    const rows: string[] = [];
    const tallies: KindTally[] = [];
    const count = (reason: string, n: number): void => {
        reasons.set(reason, (reasons.get(reason) ?? 0) + n);
    };
    const dayWordsPerReminder = PLACES.length * 2 ** DAY_FIELDS.length;
    const wordsPerReminder = dayWordsPerReminder * MOMENTS.length;

    for (const k of KINDS) {
        const tally: KindTally = {
            name: k.name,
            words: 0,
            possible: 0,
            impossible: 0,
            yes: Object.fromEntries(ANSWER_FIELDS.map((f) => [f, 0])) as Record<keyof TreeAnswer, number>,
        };
        tallies.push(tally);
        if (wantRows) {
            rows.push('');
            rows.push(`== ${k.name} ==`);
        }

        for (const canBeSnoozed of YES_NO) {
          for (const canBeDelayed of YES_NO) {
            for (const hasTime of YES_NO) {
                for (const waitsUntilNear of YES_NO) {
                    for (const whenMissed of WHEN_MISSED) {
                        const r: ReminderFacts = {
                            kind: k.kind,
                            livesOnDaily: k.livesOnDaily,
                            tickLasts: k.tickLasts,
                            ...k.missedLine,
                            canBeSnoozed,
                            canBeDelayed,
                            repeats: k.repeats,
                            hasTime,
                            waitsUntilNear,
                            whenMissed,
                        };
                        tally.words += wordsPerReminder;
                        const rWhy = reminderImpossible(r);
                        if (rWhy) {
                            tally.impossible += wordsPerReminder;
                            count(rWhy, wordsPerReminder);
                            continue;
                        }
                        const head = `snooze ${yn(canBeSnoozed)} delay ${yn(canBeDelayed)} time ${yn(hasTime)} waits ${yn(waitsUntilNear)} missed ${whenMissed.padEnd(16)}`;
                        walkDays(r, head, tally, count, problems, wantRows ? rows : null);
                    }
                }
            }
          }
        }
    }
    return { tallies, reasons, problems, rows };
}

function walkDays(
    r: ReminderFacts,
    head: string,
    tally: KindTally,
    count: (reason: string, n: number) => void,
    problems: string[],
    rows: string[] | null,
): void {
    const combos = 2 ** DAY_FIELDS.length;
    for (const place of PLACES) {
        for (let bits = 0; bits < combos; bits++) {
            const d = { place } as DayFacts;
            DAY_FIELDS.forEach((f, i) => {
                d[f] = (bits & (1 << i)) !== 0;
            });
            const dWhy = dayImpossible(r, d);
            if (dWhy) {
                tally.impossible += MOMENTS.length;
                count(dWhy, MOMENTS.length);
                continue;
            }
            let dayAnswer: TreeAnswer | null = null;
            let snoozeColumn = '';
            for (const m of MOMENTS) {
                const mWhy = momentImpossible(r, m);
                if (mWhy) {
                    tally.impossible++;
                    count(mWhy, 1);
                    snoozeColumn += '-';
                    continue;
                }
                const word: ControlWord = { reminder: r, day: d, moment: m };
                const a = decide(word);
                tally.possible++;
                for (const f of ANSWER_FIELDS) {
                    if (typeof a[f] !== 'boolean') problems.push(`${tally.name}: no ${f} for ${JSON.stringify(word)}`);
                    else if (a[f]) tally.yes[f]++;
                }
                const broken = brokenClaim(word, a);
                if (broken) problems.push(`${tally.name}: ${broken} for ${JSON.stringify(word)}`);
                // Everything but the Snooze button and the snoozed line is the same for every moment.
                if (dayAnswer === null) dayAnswer = a;
                else {
                    for (const f of ANSWER_FIELDS) {
                        if (f !== 'hasSnoozeButton' && f !== 'takesSnooze' && f !== 'showsSnoozedLine' && f !== 'showsComingUpLine' && a[f] !== dayAnswer[f]) {
                            problems.push(`${tally.name}: ${f} changed with the moment for ${JSON.stringify(word)}`);
                        }
                    }
                }
                snoozeColumn += yn(a.hasSnoozeButton);
            }
            if (rows && dayAnswer) {
                rows.push(
                    `${head} | ${place.padEnd(5)} ${DAY_FIELDS.map((f) => yn(d[f])).join('')}` +
                        ` | belongs ${yn(dayAnswer.belongsOnDaily)} daily ${yn(dayAnswer.showsOnDaily)} usual ${yn(dayAnswer.setsUsualAlert)}` +
                        ` snz ${yn(dayAnswer.setsSnoozeAlert)} missed ${yn(dayAnswer.calledMissed)}` +
                        ` warn ${yn(dayAnswer.carriesNotDoneWarning)} tick ${yn(dayAnswer.tickShows)}` +
                        ` button ${snoozeColumn}`,
                );
            }
        }
    }
}

/** Claims every answer must keep, from the design. Returns the broken one. */
function brokenClaim(w: ControlWord, a: TreeAnswer): string | null {
    const d = w.day;
    const dealt = d.doneCoversThisDay || d.skipCoversThisDay;
    if (a.carriesNotDoneWarning && !a.showsOnDaily) return 'a warning that is not on Daily';
    if (a.carriesNotDoneWarning && dealt) return 'a warning after Done or Skip';
    if (a.carriesNotDoneWarning && !d.missedOnRecord) return 'a warning with no missed day on record';
    if (a.calledMissed && d.place !== 'past') return 'missed before its day was over';
    if (a.calledMissed && dealt) return 'missed after Done or Skip';
    if (a.calledMissed && d.goneByWhenSaved) return 'missed at a time that never spoke';
    if (a.calledMissed && d.snoozedAwayFromThisDay) return 'missed on the day a snooze left';
    if (a.setsSnoozeAlert && !d.snoozedToThisDay) return 'a snooze alert off the snooze day';
    if (a.setsUsualAlert && (dealt || d.snoozedAwayFromThisDay)) return 'a usual alert on a quieted day';
    if (a.hasSnoozeButton && (dealt || !w.moment.alertHasCome || w.moment.snoozeWaiting)) {
        return 'a Snooze button where Snooze waits';
    }
    if (a.takesSnooze && !a.hasSnoozeButton) return 'a Snooze taken with no button';
    if (a.takesSnooze && d.place === 'past') return 'a Snooze taken after its day';
    if (a.hasSnoozeButton && d.place === 'past' && !w.reminder.canBeDelayed) return 'a button after its day with no Delay';
    if (a.showsSnoozedLine && !w.moment.snoozeWaiting) return 'a snoozed line with no snooze waiting';
    if (a.tickShows && !d.doneCoversThisDay) return 'a tick without Done';
    if (a.showsComingUpLine && !w.moment.earlyReminderUnanswered) return 'a Coming up line with no early reminder unanswered';
    if (a.showsComingUpLine && d.place === 'past') return 'a Coming up line after its day';
    if (a.showsComingUpLine && dealt) return 'a Coming up line after Done or Skip';
    const itsDay = d.fallsOnThisDay || d.snoozedToThisDay || w.reminder.livesOnDaily;
    if (a.belongsOnDaily && (d.snoozedAwayFromThisDay || !itsDay)) {
        return 'belongs on a day that is not its own';
    }
    if (a.belongsOnDaily && d.doneCoversThisDay && !w.reminder.livesOnDaily) return 'a visitor belongs after Done';
    return null;
}

// ---------------------------------------------------------------------------
// Words for the pinned checks
// ---------------------------------------------------------------------------

function reminderOf(kind: ReminderKind, over: Partial<ReminderFactsFields> = {}): ReminderFacts {
    const k = KINDS.find((row) => row.kind === kind)!;
    return {
        kind,
        livesOnDaily: k.livesOnDaily,
        tickLasts: k.tickLasts,
        ...k.missedLine,
        canBeSnoozed: true,
        canBeDelayed: k.canBeDelayed,
        repeats: k.repeats,
        hasTime: true,
        waitsUntilNear: false,
        whenMissed: 'unanswered',
        ...over,
    };
}

function dayOf(place: DayPlace, over: Partial<DayFacts> = {}): DayFacts {
    return {
        fallsOnThisDay: true,
        snoozedToThisDay: false,
        snoozedAwayFromThisDay: false,
        doneCoversThisDay: false,
        doneTappedToday: false,
        doneWhileOnDaily: false,
        skipCoversThisDay: false,
        place,
        goneByWhenSaved: false,
        pastAtMostThreeDays: false,
        pastAtMostAWeek: false,
        nextOneHasComeDue: false,
        // A past day in these checks is one the morning roll wrote as missed,
        // unless a check says otherwise.
        missedOnRecord: place === 'past',
        doneOrSnoozedSince: false,
        nearEnoughToAlert: true,
        ...over,
    };
}

const NO_ALERT: MomentFacts = { alertHasCome: false, snoozeWaiting: false, earlyReminderUnanswered: false };
const ALERT_CAME: MomentFacts = { alertHasCome: true, snoozeWaiting: false, earlyReminderUnanswered: false };

function ask(r: ReminderFacts, d: DayFacts, m: MomentFacts = ALERT_CAME): TreeAnswer {
    const word = { reminder: r, day: d, moment: m };
    const why = reminderImpossible(r) ?? dayImpossible(r, d) ?? momentImpossible(r, m);
    assert(why === null, `the pinned word cannot happen: ${why}`);
    return decide(word);
}

const THREE_DAYS_PAST = { pastAtMostThreeDays: true, pastAtMostAWeek: true };
const A_WEEK_PAST = { pastAtMostAWeek: true };

/** True when the word has a Snooze button. */
function snoozes(r: ReminderFacts, d: DayFacts): boolean {
    return ask(r, d).hasSnoozeButton;
}

// ---------------------------------------------------------------------------
// The checks
// ---------------------------------------------------------------------------

export function runTreeTests(printRows = false): void {
    const result = walk(printRows);

    test('Every possible word reaches a whole answer and keeps the design claims', () => {
        assert(result.problems.length === 0, result.problems.slice(0, 5).join('\n      '));
    });

    test('Every kind has possible words, and impossible ones are counted', () => {
        for (const t of result.tallies) {
            assert(t.possible > 0, `${t.name} has no possible word`);
            assert(t.possible + t.impossible === t.words, `${t.name} lost words in the walk`);
        }
    });

    // Not done, after its day.
    test('A Daily missed yesterday is called missed and carries no warning', () => {
        const a = ask(reminderOf('daily'), dayOf('past', { nextOneHasComeDue: true }));
        assert(a.calledMissed, 'expected missed');
        assert(!a.carriesNotDoneWarning, 'expected no warning');
    });

    test('An Appointment past and not done keeps its warning on Daily until it is dealt with', () => {
        const a = ask(reminderOf('appointments'), dayOf('past'));
        assert(a.carriesNotDoneWarning && a.showsOnDaily, 'expected the warning on Daily weeks later');
        const done = ask(reminderOf('appointments'), dayOf('past', { doneCoversThisDay: true }));
        assert(!done.carriesNotDoneWarning, 'Done takes the warning away');
    });

    test('A Weekly with no answer keeps its warning three days, then drops it', () => {
        assert(ask(reminderOf('weekly'), dayOf('past', THREE_DAYS_PAST)).carriesNotDoneWarning, 'day three: warning');
        assert(!ask(reminderOf('weekly'), dayOf('past', A_WEEK_PAST)).carriesNotDoneWarning, 'day four: none');
    });

    test('A Monthly, Quarterly or Yearly with no answer keeps its warning a week', () => {
        for (const kind of ['monthly', 'quarterly', 'yearly'] as const) {
            assert(ask(reminderOf(kind), dayOf('past', A_WEEK_PAST)).carriesNotDoneWarning, `${kind}: within a week`);
            assert(!ask(reminderOf(kind), dayOf('past')).carriesNotDoneWarning, `${kind}: after a week`);
        }
    });

    // "If it is missed" (#160-new): the answer decides, not the kind.
    // Piece 5a: the middle answer lasts until the new one is marked Done or snoozed.
    test('Hold until the next: the warning stays past the next one, until it is done or snoozed', () => {
        for (const kind of ['daily', 'weekly', 'yearly', 'birthdays'] as const) {
            const held = reminderOf(kind, { whenMissed: 'holdUntilNext' });
            assert(ask(held, dayOf('past')).carriesNotDoneWarning, `${kind}: up before the next`);
            assert(
                ask(held, dayOf('past', { nextOneHasComeDue: true })).carriesNotDoneWarning,
                `${kind}: still up once the next one comes due`,
            );
            const acted = ask(held, dayOf('past', { nextOneHasComeDue: true, doneOrSnoozedSince: true }));
            assert(!acted.carriesNotDoneWarning, `${kind}: gone once the new one is done or snoozed`);
            assert(acted.calledMissed, `${kind}: still missed`);
        }
    });

    test('Done or Snooze since does not take away a line held until deleted', () => {
        const held = reminderOf('daily', { whenMissed: 'holdUntilDeleted' });
        const a = ask(held, dayOf('past', { nextOneHasComeDue: true, doneOrSnoozedSince: true }));
        assert(a.carriesNotDoneWarning, 'expected the line to stay until it is deleted');
    });

    test('A past day not on the missed record carries no warning: its line was deleted', () => {
        for (const whenMissed of ['holdUntilDeleted', 'holdUntilNext', 'unanswered'] as const) {
            const a = ask(reminderOf('weekly', { whenMissed }), dayOf('past', { missedOnRecord: false, ...THREE_DAYS_PAST }));
            assert(!a.carriesNotDoneWarning && !a.showsOnDaily, `${whenMissed}: expected no warning`);
            assert(a.calledMissed, `${whenMissed}: still missed`);
        }
    });

    test('Hold until deleted: the warning stays, even after the next one comes', () => {
        for (const kind of ['daily', 'weekly', 'monthly', 'birthdays'] as const) {
            const held = reminderOf(kind, { whenMissed: 'holdUntilDeleted' });
            assert(ask(held, dayOf('past', { nextOneHasComeDue: true })).carriesNotDoneWarning, `${kind}: still up`);
        }
        const done = ask(reminderOf('weekly', { whenMissed: 'holdUntilDeleted' }), dayOf('past', { doneCoversThisDay: true }));
        assert(!done.carriesNotDoneWarning, 'Done still takes it away');
    });

    test('Drop it: the opening message names it, and then it is gone, on every kind (Patrick, 179-new)', () => {
        for (const kind of ['weekly', 'monthly', 'quarterly', 'yearly', 'birthdays'] as const) {
            const a = ask(reminderOf(kind, { whenMissed: 'drop' }), dayOf('past'));
            assert(!a.carriesNotDoneWarning, `${kind}: no missed line`);
            assert(a.calledMissed, `${kind}: the opening message names it`);
        }
    });

    test('A short while: three days on Weekly, a week on the others (Patrick, 179-new)', () => {
        const weekly = reminderOf('weekly', { whenMissed: 'holdAWhile' });
        assert(ask(weekly, dayOf('past', THREE_DAYS_PAST)).carriesNotDoneWarning, 'Weekly: within three days');
        assert(!ask(weekly, dayOf('past', A_WEEK_PAST)).carriesNotDoneWarning, 'Weekly: gone after three days');
        for (const kind of ['monthly', 'quarterly', 'yearly', 'birthdays'] as const) {
            const held = reminderOf(kind, { whenMissed: 'holdAWhile' });
            assert(ask(held, dayOf('past', A_WEEK_PAST)).carriesNotDoneWarning, `${kind}: within a week`);
            assert(!ask(held, dayOf('past')).carriesNotDoneWarning, `${kind}: gone after a week`);
        }
    });

    test('A short while on Daily: three days, even after the next day\'s one comes due (Patrick, 181-new)', () => {
        const daily = reminderOf('daily', { whenMissed: 'holdAWhile' });
        const nextCame = { nextOneHasComeDue: true };
        assert(ask(daily, dayOf('past', { ...THREE_DAYS_PAST, ...nextCame })).carriesNotDoneWarning, 'within three days, past the next one');
        assert(!ask(daily, dayOf('past', { ...A_WEEK_PAST, ...nextCame })).carriesNotDoneWarning, 'gone after three days');
        assert(!ask(daily, dayOf('past', { ...THREE_DAYS_PAST, doneCoversThisDay: true })).carriesNotDoneWarning, 'Done takes it away');
        const weekly = reminderOf('weekly', { whenMissed: 'holdAWhile' });
        assert(!ask(weekly, dayOf('past', { ...THREE_DAYS_PAST, ...nextCame })).carriesNotDoneWarning, 'Weekly still stops at the next one');
    });

    test('Drop it on a Daily: no line at all, only the missed notice', () => {
        const a = ask(reminderOf('daily', { whenMissed: 'drop' }), dayOf('past'));
        assert(!a.carriesNotDoneWarning && !a.showsOnDaily, 'expected no line');
        assert(a.calledMissed, 'expected the notice to name it');
    });

    test('Who is asked: only a reminder that repeats, and only with a time', () => {
        for (const kind of ['appointments', 'bucketlist'] as const) {
            assert(reminderImpossible(reminderOf(kind, { whenMissed: 'holdUntilDeleted' })) !== null, `${kind}: not asked`);
            assert(reminderImpossible(reminderOf(kind)) === null, `${kind}: unanswered`);
        }
        assert(reminderImpossible(reminderOf('daily', { whenMissed: 'drop', hasTime: false })) !== null, 'no time');
        assert(reminderImpossible(reminderOf('birthdays', { whenMissed: 'holdUntilNext' })) === null, 'Birthdays: next');
    });

    test('A Birthday keeps its warning a week', () => {
        assert(ask(reminderOf('birthdays'), dayOf('past', A_WEEK_PAST)).carriesNotDoneWarning, 'within a week');
        assert(!ask(reminderOf('birthdays'), dayOf('past')).carriesNotDoneWarning, 'after a week');
    });

    test('Snooze takes the warning away', () => {
        const a = ask(reminderOf('appointments'), dayOf('past', { snoozedAwayFromThisDay: true }));
        assert(!a.carriesNotDoneWarning, 'expected no warning once snoozed to another day');
    });

    // The morning roll.
    test('A skipped day is not called missed', () => {
        const a = ask(reminderOf('weekly'), dayOf('past', { skipCoversThisDay: true, ...THREE_DAYS_PAST }));
        assert(!a.calledMissed && !a.carriesNotDoneWarning, 'expected neither missed nor a warning');
    });

    test('A snooze to a later time the same day, not done, is still called missed', () => {
        const a = ask(reminderOf('daily'), dayOf('past', { snoozedToThisDay: true }));
        assert(a.calledMissed, 'expected missed');
    });

    test('A snooze to another day is not called missed on the day it left', () => {
        const a = ask(reminderOf('monthly'), dayOf('past', { snoozedAwayFromThisDay: true }));
        assert(!a.calledMissed, 'expected not missed');
    });

    test('A reminder with no time is never called missed', () => {
        const a = ask(reminderOf('appointments', { hasTime: false }), dayOf('past', { missedOnRecord: false }), NO_ALERT);
        assert(!a.calledMissed, 'expected not missed');
    });

    test('A listing with no time carries no warning', () => {
        const a = ask(reminderOf('appointments', { hasTime: false }), dayOf('past', { missedOnRecord: false }), NO_ALERT);
        assert(!a.carriesNotDoneWarning && !a.showsOnDaily, 'expected no warning and not on Daily');
    });

    test('A Daily with no time stays on Daily every day', () => {
        // The calendar finds no day for it, so stage one writes that it does not fall on today.
        const r = reminderOf('daily', { hasTime: false });
        const a = ask(r, dayOf('today', { fallsOnThisDay: false }), NO_ALERT);
        assert(a.belongsOnDaily && a.showsOnDaily, 'expected on Daily');
        assert(!a.setsUsualAlert && !a.calledMissed, 'expected no alert and not missed');
    });

    // Visitors.
    test('A visitor due today stays on Daily whatever is done with it', () => {
        const weekly = reminderOf('weekly');
        assert(ask(weekly, dayOf('today')).showsOnDaily, 'as it is');
        assert(ask(weekly, dayOf('today', { skipCoversThisDay: true })).showsOnDaily, 'Skipped');
        assert(ask(weekly, dayOf('today', { snoozedAwayFromThisDay: true })).showsOnDaily, 'snoozed to another day');
        const doneOnDaily = { doneCoversThisDay: true, doneTappedToday: true, doneWhileOnDaily: true };
        assert(ask(weekly, dayOf('today', doneOnDaily)).showsOnDaily, 'Done from Daily');
    });

    test('A Weekly marked done ahead of its day stays off Daily, is not missed, and sets no alert', () => {
        const weekly = reminderOf('weekly');
        const today = ask(weekly, dayOf('today', { doneCoversThisDay: true }));
        assert(!today.showsOnDaily, 'off Daily');
        assert(!today.setsUsualAlert, 'no alert');
        const past = ask(weekly, dayOf('past', { doneCoversThisDay: true, ...THREE_DAYS_PAST }));
        assert(!past.calledMissed, 'not missed');
    });

    test('A past one marked done from Daily today stays with the word Done that day only', () => {
        const done = { doneCoversThisDay: true, doneWhileOnDaily: true };
        assert(ask(reminderOf('appointments'), dayOf('past', { ...done, doneTappedToday: true })).showsOnDaily, 'today');
        assert(!ask(reminderOf('appointments'), dayOf('past', done)).showsOnDaily, 'not the next day');
    });

    // Alerts.
    test('Where a snooze moved it to is where it fires, and nowhere else', () => {
        const r = reminderOf('monthly');
        const left = ask(r, dayOf('today', { snoozedAwayFromThisDay: true }));
        assert(!left.setsUsualAlert && !left.setsSnoozeAlert, 'the day it left is quiet');
        const moved = ask(r, dayOf('ahead', { fallsOnThisDay: false, snoozedToThisDay: true }), NO_ALERT);
        assert(moved.setsSnoozeAlert && !moved.setsUsualAlert, 'the new day sets the snooze alert');
        const done = ask(r, dayOf('ahead', { fallsOnThisDay: false, snoozedToThisDay: true, doneCoversThisDay: true }), NO_ALERT);
        assert(!done.setsSnoozeAlert, 'Done cancels the snooze alert');
    });

    test('A kind that waits sets no alert until the day is near', () => {
        const r = reminderOf('yearly', { waitsUntilNear: true });
        assert(!ask(r, dayOf('ahead', { nearEnoughToAlert: false }), NO_ALERT).setsUsualAlert, 'far: none');
        assert(ask(r, dayOf('ahead'), NO_ALERT).setsUsualAlert, 'near: set');
    });

    // Snooze waits for the alert.
    test('Snooze waits for the alert, and comes back when the snooze fires', () => {
        const r = reminderOf('daily');
        assert(!ask(r, dayOf('today'), NO_ALERT).hasSnoozeButton, 'before the alert: none');
        assert(ask(r, dayOf('today'), ALERT_CAME).hasSnoozeButton, 'when it comes: there');
        const waiting = { alertHasCome: true, snoozeWaiting: true, earlyReminderUnanswered: false };
        assert(!ask(r, dayOf('today', { snoozedToThisDay: true }), waiting).hasSnoozeButton, 'while it waits: none');
        assert(ask(r, dayOf('today', { snoozedToThisDay: true }), ALERT_CAME).hasSnoozeButton, 'once it fires: back');
        const done = { doneCoversThisDay: true, doneTappedToday: true, doneWhileOnDaily: true };
        assert(!ask(r, dayOf('today', done)).hasSnoozeButton, 'once done: none');
        assert(!ask(r, dayOf('today', { skipCoversThisDay: true })).hasSnoozeButton, 'after Skip: none');
        assert(ask(reminderOf('weekly'), dayOf('past', THREE_DAYS_PAST)).hasSnoozeButton, 'undone, it keeps its button while it hangs');
    });

    test('A past button stays for a Delay as long as its missed line would, then goes; a Snooze ends at midnight (Patrick)', () => {
        const weekly = reminderOf('weekly', { whenMissed: 'holdAWhile' });
        assert(snoozes(weekly, dayOf('past', THREE_DAYS_PAST)), 'Weekly, a short while: within three days');
        assert(!snoozes(weekly, dayOf('past', A_WEEK_PAST)), 'Weekly, a short while: gone after three days');
        assert(!ask(weekly, dayOf('past', THREE_DAYS_PAST)).takesSnooze, 'Weekly: its Snooze choices are gone; its Delay stays');
        assert(ask(weekly, dayOf('today')).takesSnooze, 'Weekly, today: its Snooze choices are taken');
        for (const kind of ['daily', 'birthdays'] as const) {
            const held = reminderOf(kind, { whenMissed: 'holdUntilDeleted' });
            assert(!snoozes(held, dayOf('past', THREE_DAYS_PAST)), `${kind}: no Delay, so no button once its day is past`);
        }
        for (const kind of ['monthly', 'quarterly', 'yearly'] as const) {
            const held = reminderOf(kind, { whenMissed: 'holdAWhile' });
            assert(snoozes(held, dayOf('past', A_WEEK_PAST)), `${kind}, a short while: within a week`);
            assert(!snoozes(held, dayOf('past')), `${kind}, a short while: gone after a week`);
        }
        const kept = reminderOf('yearly', { whenMissed: 'holdUntilDeleted' });
        assert(snoozes(kept, dayOf('past')), 'kept until deleted: it stays');
        const dropped = reminderOf('yearly', { whenMissed: 'drop' });
        assert(!snoozes(dropped, dayOf('past', A_WEEK_PAST)), 'dropped: gone once its day is past (179-new)');
        const beside = reminderOf('yearly', { whenMissed: 'holdUntilNext' });
        assert(snoozes(beside, dayOf('past')), 'kept beside the new one: it stays');
        assert(!snoozes(beside, dayOf('past', { doneOrSnoozedSince: true })), 'until the new one is done or snoozed');
        const appointment = reminderOf('appointments', { canBeSnoozed: false });
        assert(!snoozes(appointment, dayOf('today')), 'an Appointment has no Snooze (Patrick)');
        assert(snoozes(weekly, dayOf('today')), 'on its own day the length does not count yet');
    });

    // The Done tick.
    test('The Done tick lasts as long as its kind says, whatever the answer', () => {
        const tapped = { doneCoversThisDay: true, doneTappedToday: true };
        const done = { doneCoversThisDay: true };
        assert(ask(reminderOf('daily'), dayOf('today', tapped)).tickShows, 'Daily: that day');
        assert(ask(reminderOf('appointments'), dayOf('past', done)).tickShows, 'Appointments: until deleted');
        assert(ask(reminderOf('weekly'), dayOf('past', { ...done, ...THREE_DAYS_PAST })).tickShows, 'Weekly: day three');
        assert(!ask(reminderOf('weekly'), dayOf('past', { ...done, ...A_WEEK_PAST })).tickShows, 'Weekly: day four');
        for (const whenMissed of WHEN_MISSED) {
            const monthly = reminderOf('monthly', { whenMissed });
            assert(ask(monthly, dayOf('past', { ...done, ...A_WEEK_PAST })).tickShows, `Monthly, ${whenMissed}: within a week`);
            assert(!ask(monthly, dayOf('past', done)).tickShows, `Monthly, ${whenMissed}: gone after a week`);
        }
        assert(ask(reminderOf('birthdays'), dayOf('past', { ...done, ...A_WEEK_PAST })).tickShows, 'Birthdays: within a week');
    });

    // Stage one on a real saved item.
    test('On a Monthly moved by a holiday, a Skip holds Snooze back on the moved day', () => {
        // Due Friday 25 December 2026, moved the day before for the holiday.
        const bills = {
            id: 'm', kind: 'monthly' as const, label: 'Bills',
            year: 2026, month: 11, day: 25, hour: 9, minute: 0, holidayMove: 'before' as const,
        };
        const now = new Date(2026, 11, 24, 10, 0).getTime();
        assert(alertInFront(bills, now, 'alert')?.fire === new Date(2026, 11, 24, 9, 0).getTime(), 'it fires on the 24th');
        // Skip saves the set time, the 25th, before the holiday move.
        const skipped = { ...bills, skippedCycleStamp: new Date(2026, 11, 25, 9, 0).getTime(), skippedAt: now };
        assert(skippedOnDate(skipped, new Date(2026, 11, 24, 12)), 'the Skip is for the 24th');
        assert(alertInFront(skipped, now, 'alert') === null, 'no Snooze from the alert');
        assert(alertInFront(skipped, now, 'list') === null, 'no Snooze on the row');
    });

    // The short table.
    console.log('');
    console.log('  Kind            words   possible  impossible  belongs  daily  usual  snooze  missed  button  warn   tick');
    for (const t of result.tallies) {
        const y = t.yes;
        console.log(
            `  ${t.name.padEnd(14)} ${String(t.words).padStart(7)} ${String(t.possible).padStart(9)}` +
                ` ${String(t.impossible).padStart(11)}  ${[y.belongsOnDaily, y.showsOnDaily, y.setsUsualAlert, y.setsSnoozeAlert, y.calledMissed, y.hasSnoozeButton, y.carriesNotDoneWarning, y.tickShows]
                    .map((n) => String(n).padStart(6))
                    .join(' ')}`,
        );
    }
    console.log('  Impossible, by reason:');
    for (const [reason, n] of [...result.reasons].sort((a, b) => b[1] - a[1])) {
        console.log(`    ${String(n).padStart(7)}  ${reason}`);
    }
    console.log('');

    if (printRows) {
        console.log('Day facts, in order: ' + DAY_FIELDS.join(', ') + '.');
        console.log('Snooze button, one letter per moment (alert came, snooze waiting):');
        console.log('  ' + MOMENTS.map((m) => `${yn(m.alertHasCome)}${yn(m.snoozeWaiting)}`).join(' '));
        console.log('  - is a moment that cannot happen.');
        for (const row of result.rows) console.log(row);
    }
}

// Run on its own: node --experimental-strip-types scheduler/tests/tree.test.ts --table
if (process.argv[1]?.endsWith('tree.test.ts')) {
    runTreeTests(process.argv.includes('--table'));
    report();
}
