// Tests for the reconcile.
//
// Each one hands it a wanted list and a pretended queue, and checks what it
// decided.

import { CEILING, PLACES_HELD_BACK, reconcile } from '../reconcile.ts';
import type { QueueEntry } from '../reconcile.ts';
import { readTrigger } from '../types.ts';
import type { WantedReminder, WantedTrigger } from '../types.ts';
import type { ReminderSourceCode } from '../inputshape.ts';
import { REMINDER_SOURCE_CODES } from '../translators/translate.ts';
import { assert, assertSame, test } from './runner.ts';

// Monday the first of June 2026, at nine in the morning.
const NOW = new Date(2026, 5, 1, 9, 0, 0, 0).getTime();

// Ten and eleven that same morning: the single moments the tests ask for.
const TEN: WantedTrigger = { kind: 'date', at: new Date(2026, 5, 1, 10, 0, 0, 0).getTime() };
const ELEVEN: WantedTrigger = { kind: 'date', at: new Date(2026, 5, 1, 11, 0, 0, 0).getTime() };

function want(key: string, trigger: WantedTrigger, source: ReminderSourceCode = 'daily'): WantedReminder {
    return {
        key,
        source,
        itemId: key,
        label: key,
        title: 'Daily Routine',
        body: `Time for ${key}!`,
        categoryIdentifier: 'routineactions',
        trigger,
        dueAt: trigger.at,
    };
}

function held(identifier: string, key: string, trigger: WantedTrigger | null, source = 'daily'): QueueEntry {
    return {
        identifier,
        key,
        source,
        trigger,
        dueAt: trigger === null ? null : trigger.at,
        itemId: key,
        label: key,
        title: 'Daily Routine',
        body: `Time for ${key}!`,
        categoryIdentifier: 'routineactions',
    };
}

export function runReconcileTests(): void {
    test('A wanted reminder the phone does not hold is created', () => {
        const plan = reconcile([want('daily:a:base', TEN)], [], REMINDER_SOURCE_CODES);
        assertSame(plan.create.map((r) => r.key), ['daily:a:base'], 'expected it to be created');
        assertSame(plan.cancel, [], 'nothing to cancel');
    });

    test('A reminder that is already exactly right is left alone', () => {
        const trigger: WantedTrigger = TEN;
        const plan = reconcile([want('daily:a:base', trigger)], [held('n1', 'daily:a:base', trigger)], REMINDER_SOURCE_CODES);
        assertSame(plan.create, [], 'nothing to create');
        assertSame(plan.cancel, [], 'nothing to cancel');
        assertSame(plan.keep, 1, 'it should have been kept');
    });

    test('A reminder whose time has changed is replaced', () => {
        const plan = reconcile(
            [want('daily:a:base', ELEVEN)],
            [held('n1', 'daily:a:base', TEN)],
            REMINDER_SOURCE_CODES,
        );
        assertSame(plan.replace.map((one) => one.identifier), ['n1'], 'the old one is the replacement’s identifier');
        assertSame(plan.replace.map((one) => one.reminder.key), ['daily:a:base'], 'the new one is created first');
        assertSame(plan.cancel, [], 'it is not cancelled as a leftover');
        assertSame(plan.create, [], 'it is not a fresh create');
    });

    test('A reminder the lists no longer call for is cancelled', () => {
        const plan = reconcile([], [held('n1', 'daily:gone:base', TEN)], REMINDER_SOURCE_CODES);
        assertSame(plan.cancel, ['n1'], 'expected it to be cancelled');
    });

    test('A reminder belonging to something else is never touched', () => {
        const queue: QueueEntry[] = [{ identifier: 'other1', source: 'other', trigger: { kind: 'date', at: NOW + 60000 } }];
        const plan = reconcile([], queue, REMINDER_SOURCE_CODES);
        assertSame(plan.cancel, [], 'it is not ours to cancel');
        assertSame(plan.others, 1, 'but it does take up room');
    });

    test('Done takes ownership of every queued copy carrying that item identity', () => {
        const queue: QueueEntry[] = [{
            identifier: 'retired1',
            key: 'mydaysnooze:a:base',
            source: 'mydaysnooze',
            itemId: 'a',
            trigger: { kind: 'date', at: NOW + 60000 },
        }];
        const plan = reconcile([], queue, REMINDER_SOURCE_CODES, [], ['a']);
        assertSame(plan.cancel, ['retired1'], 'a retired delay must not survive Done');
        assertSame(plan.others, 0, 'the Done item is ours even under a retired source');
    });

    test('Done removes stale copies and keeps the next legitimate cycle', () => {
        const nextTrigger: WantedTrigger = { kind: 'date', at: NOW + 24 * 60 * 60 * 1000 };
        const next = { ...want('daily:a:20260602', nextTrigger), itemId: 'a' };
        const queue: QueueEntry[] = [
            { ...held('next1', next.key, nextTrigger), itemId: 'a' },
            {
                identifier: 'base1',
                key: 'daily:a:20260601',
                source: 'daily',
                itemId: 'a',
                trigger: { kind: 'date', at: NOW + 60000 },
            },
            {
                identifier: 'delay1',
                key: 'dailysnooze:a:base',
                source: 'dailysnooze',
                itemId: 'a',
                trigger: { kind: 'date', at: NOW + 120000 },
            },
            {
                identifier: 'retired1',
                key: 'mydaysnooze:a:base',
                source: 'mydaysnooze',
                itemId: 'a',
                trigger: { kind: 'date', at: NOW + 180000 },
            },
        ];
        const plan = reconcile([next], queue, REMINDER_SOURCE_CODES, [], ['a']);
        assertSame(
            plan.cancel,
            ['base1', 'delay1', 'retired1'],
            'the old base, delay and retired copy should all go',
        );
        assertSame(plan.create, [], 'the next cycle is already standing');
        assertSame(plan.keep, 1, 'the next legitimate cycle must remain');
    });

    test('An unknown source for another item remains untouched', () => {
        const queue: QueueEntry[] = [{
            identifier: 'other1',
            key: 'other:b:base',
            source: 'other',
            itemId: 'b',
            trigger: { kind: 'date', at: NOW + 60000 },
        }];
        const plan = reconcile([], queue, REMINDER_SOURCE_CODES, [], ['a']);
        assertSame(plan.cancel, [], 'Done for one item must not take another item’s reminder');
        assertSame(plan.others, 1, 'the unrelated reminder remains outside the scheduler');
    });

    test('One of ours with no name is a leftover and is cancelled', () => {
        const queue: QueueEntry[] = [{ identifier: 'old1', source: 'daily', trigger: TEN }];
        const plan = reconcile([], queue, REMINDER_SOURCE_CODES);
        assertSame(plan.cancel, ['old1'], 'a reminder from the old way of scheduling goes');
    });

    test('The same name held twice keeps one and cancels the rest', () => {
        const trigger: WantedTrigger = TEN;
        const plan = reconcile(
            [want('daily:a:base', trigger)],
            [held('n1', 'daily:a:base', trigger), held('n2', 'daily:a:base', trigger)],
            REMINDER_SOURCE_CODES,
        );
        assertSame(plan.cancel, ['n2'], 'the copy goes');
        assertSame(plan.keep, 1, 'the first stays');
        assertSame(plan.create, [], 'nothing needs creating');
    });

    test('Reading the same thing twice changes nothing the second time', () => {
        const trigger: WantedTrigger = TEN;
        const wanted = [want('daily:a:base', trigger)];
        const first = reconcile(wanted, [], REMINDER_SOURCE_CODES);
        assertSame(first.create.length, 1, 'the first run creates it');
        const second = reconcile(wanted, [held('n1', 'daily:a:base', trigger)], REMINDER_SOURCE_CODES);
        assertSame(second.create.length, 0, 'the second run must create nothing');
        assertSame(second.cancel.length, 0, 'and cancel nothing');
    });

    test('Nothing is trimmed while the list is well under the ceiling', () => {
        const wanted = [];
        for (let n = 0; n < 20; n++) wanted.push(want(`daily:${n}:base`, { kind: 'date', at: NOW + n * 60000 }));
        const plan = reconcile(wanted, [], REMINDER_SOURCE_CODES);
        assertSame(plan.trimmed, [], 'twenty reminders is nowhere near the limit');
    });

    test('Past the ceiling, the furthest away are the ones trimmed', () => {
        const allowance = CEILING - PLACES_HELD_BACK;
        const wanted = [];
        for (let n = 0; n < allowance + 3; n++) {
            wanted.push(want(`daily:${n}:base`, { kind: 'date', at: NOW + (n + 1) * 60000 }));
        }
        const plan = reconcile(wanted, [], REMINDER_SOURCE_CODES);
        assertSame(plan.trimmed.length, 3, 'three should not fit');
        assertSame(
            plan.trimmed.map((r) => r.key),
            [`daily:${allowance}:base`, `daily:${allowance + 1}:base`, `daily:${allowance + 2}:base`],
            'the three furthest away are the ones to go',
        );
    });

    test('Reminders belonging to something else take room from the allowance', () => {
        const queue: QueueEntry[] = [];
        for (let n = 0; n < 5; n++) {
            queue.push({ identifier: `other${n}`, source: 'other', trigger: { kind: 'date', at: NOW + 60000 } });
        }
        const allowance = CEILING - PLACES_HELD_BACK - 5;
        const wanted = [];
        for (let n = 0; n < allowance + 1; n++) {
            wanted.push(want(`daily:${n}:base`, { kind: 'date', at: NOW + (n + 1) * 60000 }));
        }
        const plan = reconcile(wanted, queue, REMINDER_SOURCE_CODES);
        assertSame(plan.trimmed.length, 1, 'the five not ours push one out');
    });

    test('A reminder the phone holds but cannot describe is replaced', () => {
        const plan = reconcile(
            [want('daily:a:base', TEN)],
            [held('n1', 'daily:a:base', null)],
            REMINDER_SOURCE_CODES,
        );
        assertSame(plan.replace.map((one) => one.identifier), ['n1'], 'if we cannot tell, we do not guess');
        assertSame(plan.replace.length, 1, 'it is made afresh after the new one exists');
        assertSame(plan.cancel, [], 'the old identifier waits on the create');
    });

    test('Only a single moment reads back from an alert; anything else is unknown', () => {
        assertSame(readTrigger({ kind: 'date', at: 5 }), { kind: 'date', at: 5 }, 'a single moment reads back');
        assertSame(
            [
                readTrigger({ kind: 'daily', hour: 8, minute: 0 }),
                readTrigger({ kind: 'date' }),
                readTrigger('date'),
                readTrigger(undefined),
            ],
            [null, null, null, null],
            'an old repeat, a moment with no time, and no record at all read as unknown',
        );
    });

    test('An empty phone and an empty list means nothing to do', () => {
        const plan = reconcile([], [], REMINDER_SOURCE_CODES);
        assert(plan.cancel.length === 0 && plan.create.length === 0, 'expected nothing at all');
    });

    test('An unreadable source keeps a good reminder already queued', () => {
        const trigger: WantedTrigger = TEN;
        const plan = reconcile(
            [],
            [held('n1', 'daily:a:base', trigger)],
            REMINDER_SOURCE_CODES,
            ['daily'],
        );
        assertSame(plan.cancel, [], 'unknown is not empty, so the reminder stays');
        assertSame(plan.create, [], 'nothing is invented for the unread source');
        assertSame(plan.replace, [], 'it is not replaced either');
        assertSame(plan.keep, 1, 'the held reminder is left untouched');
    });

    test('A change to the time an alert is for replaces the held reminder', () => {
        const wanted = { ...want('monthly:a:20260601', TEN, 'monthly'), dueAt: NOW - 60000 };
        const plan = reconcile([wanted], [held('n1', 'monthly:a:20260601', TEN, 'monthly')], REMINDER_SOURCE_CODES);
        assertSame(plan.replace.map((one) => one.identifier), ['n1'], 'it is made afresh with its time');
        const { dueAt: _dueAt, ...unread } = held('n1', 'monthly:a:20260601', TEN, 'monthly');
        void _dueAt;
        const again = reconcile([wanted], [unread], REMINDER_SOURCE_CODES);
        assertSame(again.replace.map((one) => one.identifier), ['n1'], 'so is one that carries no time');
    });

    test('A change to either mark an alert carries replaces the held reminder', () => {
        const early = want('appointments:a:r1', TEN, 'appointments');
        early.earlyReminderBit = true;
        const shifted = want('monthly:m:20260601', ELEVEN, 'monthly');
        shifted.shiftedForMissingDayBit = true;
        const plan = reconcile(
            [early, shifted],
            [
                held('n1', 'appointments:a:r1', TEN, 'appointments'),
                held('n2', 'monthly:m:20260601', ELEVEN, 'monthly'),
            ],
            REMINDER_SOURCE_CODES,
        );
        assertSame(plan.replace.map((one) => one.identifier), ['n1', 'n2'], 'each is made afresh with its mark');
        assertSame(plan.keep, 0, 'same key and time is not enough when a mark moved');
    });

    test('Changing only the visible words replaces the held reminder', () => {
        const trigger: WantedTrigger = TEN;
        const renamed = want('daily:a:base', trigger);
        renamed.label = 'Take the tablets';
        renamed.body = 'Time for Take the tablets!';
        const plan = reconcile(
            [renamed],
            [held('n1', 'daily:a:base', trigger)],
            REMINDER_SOURCE_CODES,
        );
        assertSame(plan.replace.map((one) => one.identifier), ['n1'], 'the stale banner goes after the new one exists');
        assertSame(plan.keep, 0, 'same key and time is not enough when the words moved');
        assertSame(plan.create, [], 'it is a replacement, not a second reminder');
    });

    test('Changing only the buttons replaces the held reminder', () => {
        const trigger: WantedTrigger = TEN;
        const rebuttoned = want('daily:a:base', trigger);
        rebuttoned.categoryIdentifier = 'cadenceactions';
        const plan = reconcile(
            [rebuttoned],
            [held('n1', 'daily:a:base', trigger)],
            REMINDER_SOURCE_CODES,
        );
        assertSame(plan.replace.map((one) => one.reminder.categoryIdentifier), ['cadenceactions'], 'the new button set reaches the queue');
        assertSame(plan.keep, 0, 'same key and time is not enough when the buttons moved');
    });
}
