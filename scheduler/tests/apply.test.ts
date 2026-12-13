// Tests for the apply order and the one walk that carries it out: cancel what
// is no longer wanted first, create a replacement before removing the old one,
// make the new ones last, and read the queue back to judge each cancel. The
// walk runs on a stand-in phone, the same walk the app runs.

import { applyOpsFor, runApplyOps, type ApplyPhone } from '../apply.ts';
import type { Plan } from '../reconcile.ts';
import type { WantedReminder, WantedTrigger } from '../types.ts';
import { assert, assertSame, asyncTest } from './runner.ts';

const trigger: WantedTrigger = { kind: 'date', at: new Date(2026, 5, 1, 8, 0, 0, 0).getTime() };

function reminder(key: string): WantedReminder {
    return {
        key,
        source: 'daily',
        itemId: key,
        label: key,
        title: 'Daily Routine',
        body: `Time for ${key}!`,
        categoryIdentifier: 'routineactions',
        trigger,
        dueAt: trigger.at,
    };
}

function emptyPlan(changes: Partial<Plan> = {}): Plan {
    return {
        cancel: [],
        create: [],
        replace: [],
        keep: 0,
        trimmed: [],
        others: 0,
        ...changes,
    };
}

/** A stand-in phone: its queue, and every call made to it, in order. */
interface StandInPhone extends ApplyPhone {
    queue: Set<string>;
    calls: string[];
}

/**
 * A phone holding `start`. A create can be made to fail; a cancel can be made
 * to throw, or to be ignored the first so many times it is asked; the queue
 * can be made unreadable.
 */
function standInPhone(
    start: string[],
    how: { createFails?: boolean; cancelThrows?: boolean; cancelIgnoredTimes?: number; unreadable?: boolean } = {},
): StandInPhone {
    const queue = new Set(start);
    const calls: string[] = [];
    const asked = new Map<string, number>();
    return {
        queue,
        calls,
        create: async (one) => {
            calls.push(`create:${one.key}`);
            if (how.createFails) throw new Error('could not be made');
            queue.add(one.key);
        },
        cancel: async (identifier) => {
            calls.push(`cancel:${identifier}`);
            const times = (asked.get(identifier) ?? 0) + 1;
            asked.set(identifier, times);
            if (times > (how.cancelIgnoredTimes ?? 0)) queue.delete(identifier);
            if (how.cancelThrows) throw new Error('not found');
        },
        held: async () => {
            if (how.unreadable) throw new Error('the queue cannot be read');
            return new Set(queue);
        },
    };
}

export async function runApplyTests(): Promise<void> {
    await asyncTest('A replacement is created before the old identifier is cancelled', async () => {
        const phone = standInPhone(['old1']);
        const plan = emptyPlan({
            replace: [{ identifier: 'old1', reminder: reminder('daily:a:base') }],
        });
        await runApplyOps(applyOpsFor(plan), phone);
        assertSame(
            phone.calls,
            ['create:daily:a:base', 'cancel:old1'],
            'the new request exists before the old one is taken off',
        );
    });

    await asyncTest('Unwanted reminders go first, then replacements, then new ones (Patrick)', async () => {
        const phone = standInPhone(['gone1', 'old1']);
        const plan = emptyPlan({
            cancel: ['gone1'],
            replace: [{ identifier: 'old1', reminder: reminder('daily:a:base') }],
            create: [reminder('daily:b:base')],
        });
        await runApplyOps(applyOpsFor(plan), phone);
        assertSame(
            phone.calls,
            ['cancel:gone1', 'create:daily:a:base', 'cancel:old1', 'create:daily:b:base'],
            'a place is freed before anything is made, so the phone is never asked to hold more than one over',
        );
    });

    await asyncTest('A failed replacement create leaves the old reminder in place', async () => {
        const phone = standInPhone(['old1'], { createFails: true });
        const plan = emptyPlan({
            replace: [{ identifier: 'old1', reminder: reminder('daily:a:base') }],
        });
        const said = await runApplyOps(applyOpsFor(plan), phone);
        assertSame(phone.calls, ['create:daily:a:base'], 'the old reminder is never asked to go');
        assert(phone.queue.has('old1'), 'the old reminder is not lost');
        assertSame(said.failedToCreate, 1, 'the fault is counted');
        assertSame(said.created, 0, 'nothing new was made');
        assertSame(said.cancelled, 0, 'nothing was taken off');
    });

    await asyncTest('A request that is simply no longer wanted is still cancelled', async () => {
        const phone = standInPhone(['gone1']);
        const said = await runApplyOps(applyOpsFor(emptyPlan({ cancel: ['gone1'] })), phone);
        assert(!phone.queue.has('gone1'), 'an unwanted reminder still goes');
        assertSame(said.cancelled, 1, 'the read-back finds it gone');
        assertSame(said.failedToCancel, 0, 'no fault');
    });

    await asyncTest('A request still held after the second ask is counted as a fault', async () => {
        const phone = standInPhone(['stuck1'], { cancelIgnoredTimes: Infinity });
        const said = await runApplyOps(applyOpsFor(emptyPlan({ cancel: ['stuck1'] })), phone);
        assertSame(phone.calls, ['cancel:stuck1', 'cancel:stuck1'], 'it is asked once more after the read-back');
        assertSame(said.cancelled, 0, 'nothing was taken off');
        assertSame(said.failedToCancel, 1, 'the failed removal must not disappear');
    });

    await asyncTest('A request that is gone by the second ask counts as cancelled', async () => {
        const phone = standInPhone(['slow1'], { cancelIgnoredTimes: 1 });
        const said = await runApplyOps(applyOpsFor(emptyPlan({ cancel: ['slow1'] })), phone);
        assertSame(phone.calls, ['cancel:slow1', 'cancel:slow1'], 'asked twice');
        assertSame(said.cancelled, 1, 'the second read-back finds it gone');
        assertSame(said.failedToCancel, 0, 'no fault');
    });

    await asyncTest('A cancel that throws for a request already fired counts as cancelled', async () => {
        const phone = standInPhone([], { cancelThrows: true });
        const said = await runApplyOps(applyOpsFor(emptyPlan({ cancel: ['fired1'] })), phone);
        assertSame(said.cancelled, 1, 'the read-back, not the throw, says it is gone');
        assertSame(said.failedToCancel, 0, 'no fault');
    });

    await asyncTest('When the queue cannot be read, no cancel is claimed gone', async () => {
        const phone = standInPhone(['gone1'], { unreadable: true });
        const said = await runApplyOps(applyOpsFor(emptyPlan({ cancel: ['gone1'] })), phone);
        assertSame(said.cancelled, 0, 'none is claimed gone');
        assertSame(said.failedToCancel, 1, 'it is counted as a fault');
    });
}
