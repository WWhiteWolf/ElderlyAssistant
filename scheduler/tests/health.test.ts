// Tests for the record of how a run went, and for what the pop-up says.

import {
    NOTICE_ATTENTION_TITLE,
    NOTICE_FOOTER,
    NOTICE_TITLE,
    RUNS_KEPT,
    addRun,
    faultSignature,
    markSeen,
    mergeMisses,
    missSentence,
    missesForRollover,
    noticeFor,
} from '../health.ts';
import type { MissableItem, RunFault, RunRecord } from '../health.ts';
import { assert, assertSame, test } from './runner.ts';
import { SAVED } from '../../constants/saved-names.ts';

const TODAY = '2026-08-25';
const YESTERDAY = '2026-08-24';
const LAST_WEEK = '2026-08-18';

function run(faults: RunFault[] = [], changes: Partial<RunRecord> = {}): RunRecord {
    return { at: 1000, faults, created: 0, cancelled: 0, kept: 0, ...changes };
}

/** What the pop-up says for one fault on its own, or nothing when it stays quiet. */
function said(fault: RunFault): string | null {
    return noticeFor(run([fault]), null, TODAY)?.lines[0] ?? null;
}

/** The sentence of a fault that must speak; the test fails when it has none. */
function sentenceOf(fault: RunFault): string {
    const sentence = said(fault);
    if (sentence === null) throw new Error(`expected the ${fault.kind} fault to have a sentence`);
    return sentence;
}

function item(changes: Partial<MissableItem> = {}): MissableItem {
    return { id: '1', label: 'Take pills', missedDays: [new Date(2026, 7, 24, 12).getTime()], ...changes };
}

export function runHealthTests(): void {
    // Which faults reach Patrick at all.

    test('A reminder that could not be set speaks', () => {
        assert(said({ kind: 'create', count: 1 }) !== null, 'expected it to speak');
    });

    test('A reminder that could not be stopped speaks', () => {
        assert(said({ kind: 'cancel', count: 1 }) !== null, 'expected it to speak');
    });

    test('Permission being off speaks', () => {
        assert(said({ kind: 'permission' }) !== null, 'expected it to speak');
    });

    test('A list that could not be read speaks', () => {
        assert(said({ kind: 'list' }) !== null, 'expected it to speak');
    });

    test('A run that stopped part-way speaks', () => {
        assert(said({ kind: 'stopped' }) !== null, 'expected it to speak');
    });

    test('The day failing to roll over speaks', () => {
        assert(said({ kind: 'reset' }) !== null, 'expected it to speak');
    });

    test("Yesterday's banners staying up stays quiet", () => {
        assert(said({ kind: 'sweep' }) === null, 'expected silence');
    });

    // The sentences.

    test('One reminder failing is said in the singular', () => {
        const sentence = sentenceOf({ kind: 'create', count: 1 });
        assert(sentence.startsWith('1 reminder could not be set'), sentence);
        assert(sentence.includes('It is not there'), sentence);
    });

    test('Several reminders failing are said in the plural', () => {
        const sentence = sentenceOf({ kind: 'create', count: 3 });
        assert(sentence.startsWith('3 reminders could not be set'), sentence);
        assert(sentence.includes('They are not there'), sentence);
    });

    test('A failed removal says that the reminder may still arrive', () => {
        const sentence = sentenceOf({ kind: 'cancel', count: 1 });
        assert(sentence.startsWith('1 reminder that should have stopped'), sentence);
        assert(sentence.includes('may still arrive'), sentence);
    });

    test('An unreadable list is named in words, never by the storage key', () => {
        const sentence = sentenceOf({ kind: 'list' });
        assert(sentence.includes('your reminders list'), sentence);
        assert(!sentence.includes(SAVED.reminderList.name), sentence);
        assert(sentence.includes('left as they are'), 'it must not claim the reminders were taken off');
    });

    test('Permission being off says where to put it right', () => {
        const sentence = sentenceOf({ kind: 'permission' });
        assert(sentence.includes('Settings'), sentence);
        assert(sentence.includes('Notifications'), sentence);
    });

    // What names a fault, for the purpose of not repeating it.

    test('The count is left out of what names a failed create', () => {
        assert(
            faultSignature({ kind: 'create', count: 2 }) === faultSignature({ kind: 'create', count: 5 }),
            'expected two counts to name the same trouble',
        );
    });

    test('The count is left out of what names a failed removal', () => {
        assert(
            faultSignature({ kind: 'cancel', count: 2 }) === faultSignature({ kind: 'cancel', count: 5 }),
            'expected two counts to name the same trouble',
        );
    });

    test('An unread list and a day not rolled over are not confused', () => {
        assert(
            faultSignature({ kind: 'list' })
                !== faultSignature({ kind: 'reset' }),
            'expected different names',
        );
    });

    // Keeping the runs.

    test('The newest run goes at the front', () => {
        const after = addRun([run([], { at: 1 })], run([], { at: 2 }));
        assert(after[0].at === 2, 'expected the newest first');
    });

    test('Only the last several runs are kept', () => {
        let records: RunRecord[] = [];
        for (let i = 0; i < RUNS_KEPT + 5; i++) records = addRun(records, run([], { at: i }));
        assert(records.length === RUNS_KEPT, `expected ${RUNS_KEPT}, got ${records.length}`);
    });

    test('A failure at breakfast survives a good run at noon', () => {
        let records = addRun([], run([{ kind: 'stopped' }], { at: 1 }));
        records = addRun(records, run([], { at: 2 }));
        assert(records[1].faults.length === 1, 'expected the earlier failure still there');
    });

    // What the pop-up says.

    test('A run that went well says nothing', () => {
        assert(noticeFor(run(), null, TODAY) === null, 'expected silence');
    });

    test('A module that has never run says nothing', () => {
        assert(noticeFor(null, null, TODAY) === null, 'expected silence');
    });

    test('A run with only a sweep fault says nothing', () => {
        const notice = noticeFor(run([{ kind: 'sweep' }]), null, TODAY);
        assert(notice === null, 'expected silence');
    });

    test('A failed day rollover raises the pop-up', () => {
        const notice = noticeFor(run([{ kind: 'reset' }]), null, TODAY);
        assert(notice !== null, 'expected a notice');
        assert(notice!.lines[0].includes('could not finish starting the day'), notice!.lines[0]);
    });

    test('A sweep fault is left out when a reset fault speaks', () => {
        const notice = noticeFor(run([{ kind: 'sweep' }, { kind: 'reset' }]), null, TODAY);
        assert(notice!.lines.length === 1, `expected one line, got ${notice!.lines.length}`);
    });

    test('A loud fault carries the heading and the footer', () => {
        const notice = noticeFor(run([{ kind: 'stopped' }]), null, TODAY);
        assert(notice !== null, 'expected a notice');
        assert(notice!.title === NOTICE_TITLE, notice!.title);
        assert(notice!.footer === NOTICE_FOOTER, notice!.footer);
    });

    test('A reminder that may still arrive gets the truthful heading', () => {
        const notice = noticeFor(run([{ kind: 'cancel', count: 1 }]), null, TODAY);
        assert(notice !== null, 'expected a notice');
        assert(notice!.title === NOTICE_ATTENTION_TITLE, notice!.title);
    });

    test('A quiet fault is left out of a notice raised by a loud one', () => {
        const notice = noticeFor(run([{ kind: 'sweep' }, { kind: 'stopped' }]), null, TODAY);
        assert(notice!.lines.length === 1, `expected one line, got ${notice!.lines.length}`);
    });

    test('Permission is said first, then missing and unstopped reminders, then the run', () => {
        const notice = noticeFor(
            run([
                { kind: 'stopped' },
                { kind: 'list' },
                { kind: 'cancel', count: 1 },
                { kind: 'create', count: 1 },
                { kind: 'permission' },
            ]),
            null,
            TODAY,
        );
        assertSame(
            notice!.signatures,
            ['permission', 'create', 'cancel', 'list', 'stopped'],
            'the wrong order',
        );
    });

    // The once-a-day rule.

    test('A fault tapped away today is not said again today', () => {
        const seen = markSeen(null, ['stopped'], TODAY);
        assert(noticeFor(run([{ kind: 'stopped' }]), seen, TODAY) === null, 'expected silence');
    });

    test('A fault tapped away yesterday is said again today', () => {
        const seen = markSeen(null, ['stopped'], YESTERDAY);
        assert(noticeFor(run([{ kind: 'stopped' }]), seen, TODAY) !== null, 'expected it said again');
    });

    test('A fault not yet tapped away shows at once, beside a dismissed one', () => {
        const seen = markSeen(null, ['stopped'], TODAY);
        const notice = noticeFor(run([{ kind: 'stopped' }, { kind: 'permission' }]), seen, TODAY);
        assertSame(notice!.signatures, ['permission'], 'expected only the new one');
    });

    test('More reminders failing later the same day does not nag', () => {
        const seen = markSeen(null, ['create'], TODAY);
        assert(noticeFor(run([{ kind: 'create', count: 9 }]), seen, TODAY) === null, 'expected silence');
    });

    test('Dismissing this afternoon keeps what was dismissed this morning', () => {
        const morning = markSeen(null, ['permission'], TODAY);
        const afternoon = markSeen(morning, ['stopped'], TODAY);
        assertSame(afternoon.dismissed, ['permission', 'stopped'], 'lost the morning');
    });

    test("Yesterday's note is dropped rather than added to", () => {
        const before = markSeen(null, ['permission'], YESTERDAY);
        const after = markSeen(before, ['stopped'], TODAY);
        assertSame(after, { day: TODAY, dismissed: ['stopped'] }, 'expected a fresh note');
    });

    test('Tapping the same fault away twice does not write it down twice', () => {
        const once = markSeen(null, ['stopped'], TODAY);
        const twice = markSeen(once, ['stopped'], TODAY);
        assertSame(twice.dismissed, ['stopped'], 'expected one entry');
    });

    test('Only the newest run is spoken about, so a cured fault stops nagging', () => {
        const records = addRun([run([{ kind: 'stopped' }], { at: 1 })], run([], { at: 2 }));
        assert(noticeFor(records[0], null, TODAY) === null, 'expected silence');
    });

    // The reminders that never reached him.

    test('An item left undone yesterday is a miss', () => {
        const misses = missesForRollover([item()]);
        assertSame(
            misses,
            [{ itemId: '1', label: 'Take pills', forDay: YESTERDAY }],
            'expected one miss',
        );
    });

    // The tree decides what was missed (piece 5a); the notice only names it.
    test('An item the tree did not call missed on any day is not a miss', () => {
        const misses = missesForRollover([item({ missedDays: [] })]);
        assert(misses.length === 0, 'expected no miss');
    });

    test('A stretch away still gives one miss per item, dated the last day it was missed', () => {
        const days = [new Date(2026, 7, 21, 12).getTime(), new Date(2026, 7, 24, 12).getTime()];
        const misses = missesForRollover(
            [item({ id: '1', missedDays: days }), item({ id: '2', missedDays: days.slice(0, 1) })],
        );
        assertSame(misses.map((m) => m.forDay), [YESTERDAY, '2026-08-21'], 'expected yesterday, then Friday');
    });

    test('A fresh miss replaces the one already waiting for that item', () => {
        const waiting = [{ itemId: '1', label: 'Take pills', forDay: LAST_WEEK }];
        const merged = mergeMisses(waiting, missesForRollover([item()]));
        assertSame(merged.map((m) => m.forDay), [YESTERDAY], 'expected the newer one only');
    });

    test("A miss from yesterday is said as 'yesterday'", () => {
        const said = missSentence(
            { itemId: '1', label: 'Take pills', forDay: YESTERDAY },
            TODAY,
        );
        assert(said === 'Take pills from yesterday is hanging!', said);
    });

    test('An older miss is said by its day, as the pages write it', () => {
        const said = missSentence(
            { itemId: '1', label: 'Take pills', forDay: LAST_WEEK },
            TODAY,
        );
        assertSame(said, 'Take pills from Tue Aug 18 is hanging!', 'the wrong words');
    });

    test('A miss from last year is said with its year', () => {
        const said = missSentence(
            { itemId: '1', label: 'Take pills', forDay: '2025-12-30' },
            '2026-01-02',
        );
        assertSame(said, 'Take pills from Tue Dec 30, 2025 is hanging!', 'the wrong words');
    });

    test('Yesterday is yesterday across the new year', () => {
        const said = missSentence(
            { itemId: '1', label: 'Take pills', forDay: '2025-12-31' },
            '2026-01-01',
        );
        assertSame(said, 'Take pills from yesterday is hanging!', 'the wrong words');
    });

    test('A miss whose day cannot be read is said without a day', () => {
        const said = missSentence(
            { itemId: '1', label: 'Take pills', forDay: 'not a day' },
            TODAY,
        );
        assertSame(said, 'Take pills is hanging!', 'the wrong words');
    });

    test('A miss raises the pop-up on its own, with no fault at all', () => {
        const misses = missesForRollover([item()]);
        const notice = noticeFor(run(), null, TODAY, misses);
        assert(notice !== null, 'expected a notice');
        assertSame(notice!.lines, ['Take pills from yesterday is hanging!'], 'the wrong line');
    });

    test('The faults are said before the misses', () => {
        const misses = missesForRollover([item()]);
        const notice = noticeFor(run([{ kind: 'permission' }]), null, TODAY, misses);
        assert(notice!.lines.length === 2, `expected two lines, got ${notice!.lines.length}`);
        assert(notice!.lines[1].includes('hanging'), 'expected the miss last');
    });

    test('A miss is shown even when its fault was already tapped away today', () => {
        const seen = markSeen(null, ['permission'], TODAY);
        const misses = missesForRollover([item()]);
        const notice = noticeFor(run([{ kind: 'permission' }]), seen, TODAY, misses);
        assertSame(notice!.lines, ['Take pills from yesterday is hanging!'], 'expected the miss alone');
    });

    test('The misses shown are named so they can be cleared for good', () => {
        const misses = missesForRollover([item()]);
        const notice = noticeFor(run(), null, TODAY, misses);
        assertSame(notice!.missIds, ['1'], 'the wrong names');
    });

    test('No faults and no misses is still silence', () => {
        assert(noticeFor(run(), null, TODAY, []) === null, 'expected silence');
    });
}
