// The apply order for a plan, and the one walk that carries it out.
//
// A replacement is created first. The old request is cancelled only after
// that create succeeds. If the create fails, the old reminder stays and the
// fault is counted. A request that is simply no longer wanted is cancelled
// in the ordinary way. Whether a cancel took is read back from the phone's
// queue afterwards, not taken from the cancel call.
//
// Nothing here touches the phone. The scheduler hands the phone's three
// calls in, so the walk the tests check is the walk the app runs.

import type { Plan } from './reconcile.ts';
import type { WantedReminder } from './types.ts';

export type ApplyOp =
    | { kind: 'create'; reminder: WantedReminder; thenCancel?: string }
    | { kind: 'cancel'; identifier: string };

/** The phone's three calls, handed in by the scheduler. */
export interface ApplyPhone {
    /** Make one request. Throws when it could not be made. */
    create: (reminder: WantedReminder) => Promise<void>;
    /** Ask for one request to be taken off. Whether it went is read back after. */
    cancel: (identifier: string) => Promise<void>;
    /** The identifiers the phone still holds. Throws when the queue cannot be read. */
    held: () => Promise<Set<string>>;
}

/** What the walk managed. A failed create is missing; a failed cancel may still arrive. */
export interface ApplyResult {
    cancelled: number;
    created: number;
    failedToCreate: number;
    failedToCancel: number;
}

/** The steps to perform, replacement creates before their cancels. */
export function applyOpsFor(plan: Plan): ApplyOp[] {
    const ops: ApplyOp[] = [];
    for (const one of plan.replace) {
        ops.push({ kind: 'create', reminder: one.reminder, thenCancel: one.identifier });
    }
    for (const reminder of plan.create) {
        ops.push({ kind: 'create', reminder });
    }
    for (const identifier of plan.cancel) {
        ops.push({ kind: 'cancel', identifier });
    }
    return ops;
}

/**
 * Walk the steps on the phone handed in.
 *
 * One reminder failing does not stop the rest. A failed replacement leaves
 * the old request in place. Every cancel is checked by reading the queue
 * back; any still held are asked once more and read back again. When the
 * queue cannot be read, none of them is claimed gone.
 */
export async function runApplyOps(ops: ApplyOp[], phone: ApplyPhone): Promise<ApplyResult> {
    let created = 0;
    let failedToCreate = 0;
    const targets = new Set<string>();

    const tryCancel = async (identifier: string): Promise<void> => {
        targets.add(identifier);
        try {
            await phone.cancel(identifier);
        } catch {
            // A request that has already fired is already absent. The read-back
            // below tells that case from a request that is still standing.
        }
    };

    for (const op of ops) {
        if (op.kind === 'create') {
            try {
                await phone.create(op.reminder);
            } catch {
                failedToCreate++;
                continue;
            }
            created++;
            if (op.thenCancel !== undefined) {
                await tryCancel(op.thenCancel);
            }
        } else {
            await tryCancel(op.identifier);
        }
    }

    if (targets.size === 0) {
        return { cancelled: 0, created, failedToCreate, failedToCancel: 0 };
    }

    let remaining = [...targets];
    try {
        const held = await phone.held();
        remaining = remaining.filter((identifier) => held.has(identifier));
    } catch {
        // The queue could not be read, so every target is still in doubt.
    }

    if (remaining.length > 0) {
        for (const identifier of remaining) {
            try {
                await phone.cancel(identifier);
            } catch {
                // The final read-back is the answer.
            }
        }
        try {
            const held = await phone.held();
            remaining = remaining.filter((identifier) => held.has(identifier));
        } catch {
            // None can be claimed gone when the phone cannot confirm the queue.
        }
    }

    const failedToCancel = remaining.length;
    return { cancelled: targets.size - failedToCancel, created, failedToCreate, failedToCancel };
}
