// Tests for the one ordered path used when Memory opens.

import {
    persistedResponseChecker,
    responseWaitsForOpening,
    rootOpeningCycle,
    sharePresentation,
} from '../opening.ts';
import { BANNER_ACTION_DEFINITIONS } from '../banneractions.ts';
import { SAVED } from '../../constants/saved-names.ts';
import { memoryStorage } from './helpers.ts';
import { assert, assertSame, asyncTest } from './runner.ts';

interface Deferred<T> {
    promise: Promise<T>;
    resolve: (value: T) => void;
}

function deferred<T>(): Deferred<T> {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((done) => {
        resolve = done;
    });
    return { promise, resolve };
}

async function nextTurn(): Promise<void> {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
}

export async function runOpeningTests(): Promise<void> {
    await asyncTest('A simultaneous opening and body response share one cycle through OK', async () => {
        const order: string[] = [];
        const schedulerFinished = deferred<void>();
        const okay = deferred<void>();
        let schedulerRuns = 0;
        let notices = 0;
        let destinations = 0;
        const cycle = rootOpeningCycle();

        // A prior launch has finished. Leaving the foreground makes its settled
        // promise ineligible for the next banner response.
        await cycle.begin({
            askApplePurchase: () => {},
            logOpened: async () => {},
            readHolidayDates: async () => {},
            runScheduler: async () => {},
            showNewYearNotice: async () => {},
            showHealthNotice: async () => {},
        });
        cycle.prepareForNext();

        // The body response wins the race by one turn. It waits for the normal
        // root opening instead of creating another opening of its own.
        const bodyResponse = cycle.releaseAfterCurrent(() => {
            destinations++;
            order.push('destination');
        });
        const normalOpening = cycle.begin({
            askApplePurchase: () => {},
            logOpened: async () => {},
            readHolidayDates: async () => {},
            runScheduler: async () => {
                schedulerRuns++;
                order.push('scheduling');
                await schedulerFinished.promise;
            },
            showNewYearNotice: async () => {},
            showHealthNotice: async () => {
                notices++;
                order.push('notice');
                await okay.promise;
            },
        });

        await nextTurn();
        assertSame(
            [schedulerRuns, notices, destinations, order],
            [1, 0, 0, ['scheduling']],
            'the normal opening should own the one scheduler sequence',
        );

        schedulerFinished.resolve(undefined);
        await nextTurn();
        assertSame(
            [schedulerRuns, notices, destinations, order],
            [1, 1, 0, ['scheduling', 'notice']],
            'one notice should follow scheduling while the destination waits',
        );

        okay.resolve(undefined);
        await Promise.all([normalOpening, bodyResponse]);
        assertSame(
            [schedulerRuns, notices, destinations, order],
            [1, 1, 1, ['scheduling', 'notice', 'destination']],
            'OK should release exactly one destination after the one opening cycle',
        );
    });

    await asyncTest('A real notice holds the body destination until OK', async () => {
        const okay = deferred<void>();
        let presentations = 0;
        let released = false;
        const showHealthNotice = sharePresentation(async () => {
            presentations++;
            await okay.promise;
        });
        const cycle = rootOpeningCycle();

        const opening = cycle.begin({
            askApplePurchase: () => {},
            logOpened: async () => {},
            readHolidayDates: async () => {},
            runScheduler: async () => {},
            showNewYearNotice: async () => {},
            showHealthNotice,
        });
        const destination = cycle.releaseAfterCurrent(() => {
            released = true;
        });

        await nextTurn();
        assertSame([presentations, released], [1, false], 'the destination should wait behind the alert');

        okay.resolve(undefined);
        await Promise.all([opening, destination]);
        assert(released, 'OK should release the destination');
    });

    await asyncTest('No notice releases the destination immediately after housekeeping', async () => {
        const order: string[] = [];
        const cycle = rootOpeningCycle();
        const opening = cycle.begin({
            askApplePurchase: () => {
                order.push('purchase ask');
            },
            logOpened: async () => {},
            readHolidayDates: async () => {
                order.push('typed dates');
            },
            runScheduler: async () => {
                order.push('scheduler');
            },
            showNewYearNotice: async () => {},
            showHealthNotice: async () => {
                order.push('nothing to say');
            },
        });
        const destination = cycle.releaseAfterCurrent(() => {
            order.push('destination');
        });
        await Promise.all([opening, destination]);
        assertSame(
            order,
            ['purchase ask', 'typed dates', 'scheduler', 'nothing to say', 'destination'],
            'a quiet opening should have no extra stop, the purchase ask fires first without being waited on, and the typed dates are read before the alerts are set',
        );
    });

    await asyncTest('What the person has to see waits for an opening in front of them', async () => {
        const order: string[] = [];
        const okay = deferred<void>();
        const cycle = rootOpeningCycle();
        const work = (showHealthNotice: () => Promise<void>) => ({
            askApplePurchase: () => {},
            logOpened: async () => {},
            readHolidayDates: async () => {},
            runScheduler: async () => {},
            showNewYearNotice: async () => {},
            showHealthNotice,
        });

        // An alert's button, with the app closed: launched, but not in front.
        const behind = cycle.begin(work(async () => {}), false);
        const early = cycle.releaseInFront(() => { order.push('first message'); });
        await behind;
        const late = cycle.releaseInFront(() => { order.push('second message'); });
        await nextTurn();
        assertSame(order, [], 'nobody is there to see it');

        // The person opens the app, and it has a notice of its own.
        cycle.prepareForNext();
        const inFront = cycle.begin(work(async () => {
            order.push('notice');
            await okay.promise;
        }));
        await nextTurn();
        assertSame(order, ['notice'], 'the notice comes first');
        okay.resolve(undefined);
        await Promise.all([inFront, early, late]);
        assertSame(order, ['notice', 'first message', 'second message'], 'then what was waiting');

        await cycle.releaseInFront(() => { order.push('at once'); });
        assertSame(order.at(-1), 'at once', 'with the app in front there is no wait');
    });

    await asyncTest('The New Year notice comes after the health notice is closed', async () => {
        const order: string[] = [];
        const okay = deferred<void>();
        const opening = rootOpeningCycle().begin({
            askApplePurchase: () => {},
            logOpened: async () => {},
            readHolidayDates: async () => {},
            runScheduler: async () => {
                order.push('scheduling');
            },
            showHealthNotice: async () => {
                order.push('health');
                await okay.promise;
            },
            showNewYearNotice: async () => {
                order.push('new year');
            },
        });
        await nextTurn();
        assertSame(order, ['scheduling', 'health'], 'the New Year notice waits for the health notice');
        okay.resolve(undefined);
        await opening;
        assertSame(order, ['scheduling', 'health', 'new year'], 'then the New Year notice');
    });

    await asyncTest('Two notice callers share one presentation', async () => {
        const okay = deferred<void>();
        let presentations = 0;
        const showHealthNotice = sharePresentation(async () => {
            presentations++;
            await okay.promise;
        });

        const first = showHealthNotice();
        const second = showHealthNotice();
        assert(first === second, 'both callers should receive the same presentation promise');
        await nextTurn();
        assertSame(presentations, 1, 'only one native alert should be presented');

        okay.resolve(undefined);
        await Promise.all([first, second]);
    });

    await asyncTest('A failed presentation leaves the next opening free to try again', async () => {
        let attempts = 0;
        const showHealthNotice = sharePresentation(async () => {
            attempts++;
            if (attempts === 1) throw new Error('presentation failed');
        });

        try {
            await showHealthNotice();
        } catch {
            // The first failure is the condition being checked.
        }
        await showHealthNotice();
        assertSame(attempts, 2, 'failed in-flight state should always be cleared');
    });

    await asyncTest('A banner response is handled once after a cold launch', async () => {
        const { storage, store } = memoryStorage();
        let handled = 0;
        const responseKey = 'banner-12:expo.modules.notifications.actions.DEFAULT';

        const firstSession = persistedResponseChecker(storage);
        if (await firstSession(responseKey)) handled++;

        // A killed app loses its in-memory claims, but not the saved key.
        const coldSession = persistedResponseChecker(storage);
        if (await coldSession(responseKey)) handled++;

        assertSame(
            [handled, store[SAVED.lastBannerTap.name]],
            [1, responseKey],
            'the persisted notification-and-action pair should prevent replay',
        );
    });

    await asyncTest('A tap is still done when its mark cannot be read or saved', async () => {
        const refuses = async () => { throw new Error('no'); };
        const unreadable = persistedResponseChecker({ getItem: refuses, setItem: refuses });
        assert(await unreadable('banner-12:done'), 'the tap goes ahead');
        assert(!(await unreadable('banner-12:done')), 'and still counts once while the app is open');
    });

    await asyncTest('Opening actions wait for readiness while OK and Skip stay closed', async () => {
        assertSame(
            [
                responseWaitsForOpening(true),
                responseWaitsForOpening(
                    false,
                    BANNER_ACTION_DEFINITIONS.done.leavesAppClosedBit,
                ),
                responseWaitsForOpening(
                    false,
                    BANNER_ACTION_DEFINITIONS.ok.leavesAppClosedBit,
                ),
                responseWaitsForOpening(
                    false,
                    BANNER_ACTION_DEFINITIONS.skip.leavesAppClosedBit,
                ),
            ],
            [true, true, false, false],
            'only a body tap or an action that opens Memory should wait',
        );
    });
}
