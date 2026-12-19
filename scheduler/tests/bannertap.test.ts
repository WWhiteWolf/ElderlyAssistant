// Tests for what a tapped banner does (scheduler/bannertap.ts).
//
// The doors are stand-ins that write down what they were handed, so each test
// proves which door a tap goes through and with what, without the saved list.

import { bannerTapMeaningOf, bannerTapWork, type BannerTap, type BannerTapDoors } from '../bannertap.ts';
import { pushBackStampOf } from '../banneractions.ts';
import { tapOn } from '../../modules/not-saved.ts';
import { assert, assertSame, asyncTest, test } from './runner.ts';

const DUE = new Date(2026, 11, 14, 17, 0, 0, 0).getTime();
const DELIVERED = DUE + 60_000;
const FIRED = DUE + 5_000;

function tapOf(parts: Partial<BannerTap>): BannerTap {
    return {
        bodyTapBit: false,
        actionCode: 'ok',
        deliveredAt: DELIVERED,
        ...parts,
    };
}

/** Doors that write down every call, and the record they write. */
function standInDoors(): { doors: BannerTapDoors; handed: Record<string, unknown[]> } {
    const handed: Record<string, unknown[]> = {};
    const takes = (door: string) => async (...args: unknown[]) => {
        handed[door] = args;
    };
    return {
        handed,
        doors: {
            recordEarlyOk: takes('recordEarlyOk'),
            markReminderDone: takes('markReminderDone'),
            skipReminder: takes('skipReminder'),
            snoozeReminder: takes('snoozeReminder'),
        },
    };
}

export async function runBannerTapTests(): Promise<void> {
    await asyncTest('A tap on the banner’s own words answers with the reminder’s own page, and no door moves', async () => {
        const { doors, handed } = standInDoors();
        const page = await bannerTapWork(tapOf({
            bodyTapBit: true,
            carried: { source: 'weekly', itemId: 'pills' },
        }), doors);
        assertSame(page, { pathname: '/weekly', params: { highlight: 'pills' } }, 'the page');
        assertSame(Object.keys(handed), [], 'no door was used');
    });

    await asyncTest('A body tap on a banner that is not a reminder’s answers with nothing', async () => {
        const { doors } = standInDoors();
        assertSame(await bannerTapWork(tapOf({ bodyTapBit: true }), doors), null, 'nothing carried');
        assertSame(
            await bannerTapWork(tapOf({ bodyTapBit: true, carried: { source: 'somebody else', itemId: 'pills' } }), doors),
            null,
            'not one of the app’s',
        );
    });

    await asyncTest('A button the app never registered means nothing and does nothing', async () => {
        const { doors, handed } = standInDoors();
        const strange = tapOf({ actionCode: 'done', categoryName: 'okonly' });
        assertSame(bannerTapMeaningOf(strange), null, 'Done is not on the OK-only set');
        assertSame(await bannerTapWork(strange, doors), null, 'the work answers with nothing');
        assertSame(Object.keys(handed), [], 'no door was used');
        assertSame(bannerTapMeaningOf(tapOf({ actionCode: 'done' })), null, 'no button set named');
    });

    test('A body tap and Done wait for the opening; OK and Skip work with the app closed', () => {
        assertSame(bannerTapMeaningOf(tapOf({ bodyTapBit: true })), { opensMemoryBit: true }, 'the body tap');
        assertSame(
            bannerTapMeaningOf(tapOf({ actionCode: 'done', categoryName: 'routineactions' })),
            { opensMemoryBit: true },
            'Done opens Memory',
        );
        assertSame(
            bannerTapMeaningOf(tapOf({ actionCode: 'ok', categoryName: 'routineactions' })),
            { opensMemoryBit: false },
            'OK leaves it closed',
        );
        assertSame(
            bannerTapMeaningOf(tapOf({ actionCode: 'skip', categoryName: 'routineactions' })),
            { opensMemoryBit: false },
            'Skip leaves it closed',
        );
    });

    await asyncTest('Done and Skip act on the time the banner names, through their own doors', async () => {
        const done = standInDoors();
        await bannerTapWork(tapOf({
            actionCode: 'done',
            categoryName: 'routineactions',
            carried: { itemId: 'pills', dueAt: DUE, label: 'Pills' },
        }), done.doors);
        assertSame(
            done.handed.markReminderDone,
            ['pills', DUE, 'alert', tapOn('Done', 'Pills')],
            'Done, named for a save that fails',
        );

        const skip = standInDoors();
        await bannerTapWork(tapOf({
            actionCode: 'skip',
            categoryName: 'weeklyactions',
            carried: { itemId: 'pills', dueAt: DUE },
        }), skip.doors);
        assertSame(skip.handed.skipReminder, ['pills', DUE, 'alert', undefined], 'Skip, with no name to tap on');
    });

    await asyncTest('A banner with no reminder or no time changes nothing', async () => {
        const { doors, handed } = standInDoors();
        await bannerTapWork(tapOf({
            actionCode: 'done',
            categoryName: 'routineactions',
            carried: { dueAt: DUE },
        }), doors);
        await bannerTapWork(tapOf({
            actionCode: 'skip',
            categoryName: 'routineactions',
            carried: { itemId: 'pills' },
        }), doors);
        assertSame(Object.keys(handed), [], 'no door was used');
    });

    await asyncTest('OK writes the early OK down with the moment the banner spoke', async () => {
        const { doors, handed } = standInDoors();
        await bannerTapWork(tapOf({
            actionCode: 'ok',
            categoryName: 'okonly',
            carried: {
                itemId: 'pills',
                dueAt: DUE,
                label: 'Pills',
                earlyReminderBit: true,
                fires: { kind: 'date', at: FIRED },
            },
        }), doors);
        assertSame(
            handed.recordEarlyOk,
            ['pills', FIRED, DUE, true, tapOn('OK', 'Pills')],
            'the moment it carries',
        );
    });

    await asyncTest('OK on a banner that does not say when it spoke uses the delivery moment', async () => {
        const { doors, handed } = standInDoors();
        await bannerTapWork(tapOf({
            actionCode: 'ok',
            categoryName: 'routineactions',
            carried: { itemId: 'pills', dueAt: DUE },
        }), doors);
        assertSame(handed.recordEarlyOk, ['pills', DELIVERED, DUE, false, undefined], 'the delivery moment');
    });

    await asyncTest('Then keeps the shifted day and changes nothing', async () => {
        const { doors, handed } = standInDoors();
        await bannerTapWork(tapOf({
            actionCode: 'then',
            categoryName: 'shifteddayactions',
            carried: { itemId: 'pills', dueAt: DUE },
        }), doors);
        assertSame(Object.keys(handed), [], 'no door was used');
    });

    await asyncTest('A push-back hands its door the word and the one named calculation', async () => {
        const snooze = standInDoors();
        await bannerTapWork(tapOf({
            actionCode: 'snooze15',
            categoryName: 'routineactions',
            carried: { itemId: 'pills', dueAt: DUE },
        }), snooze.doors);
        const [id, push, due, place] = snooze.handed.snoozeReminder as [
            string,
            { wordCode: string; stampAt: (from: number, item: object) => number },
            number,
            string,
        ];
        assertSame([id, due, place], ['pills', DUE, 'alert'], 'the reminder and its time');
        assertSame(push.wordCode, 'snooze', 'a Snooze ends at midnight');
        assertSame(
            push.stampAt(DELIVERED, {}),
            pushBackStampOf('after15ElapsedMinutes', DELIVERED),
            '15 elapsed minutes',
        );

        const nextDay = standInDoors();
        await bannerTapWork(tapOf({
            actionCode: 'nextday',
            categoryName: 'shifteddayactions',
            carried: { itemId: 'pills', dueAt: DUE },
        }), nextDay.doors);
        const [, move] = nextDay.handed.snoozeReminder as [
            string,
            { wordCode: string; stampAt: (from: number, item: object) => number },
        ];
        assertSame(move.wordCode, 'delay', 'Next Day stands as a Delay does');
        assertSame(
            move.stampAt(DELIVERED, { hour: 9, minute: 30 }),
            pushBackStampOf('nextCalendarDayAtSavedTime', DELIVERED, { hour: 9, minute: 30 }),
            'the next day at the saved clock time',
        );
        assert(move.stampAt(DELIVERED, { hour: 9, minute: 30 }) > DELIVERED, 'and it is ahead');
    });
}
