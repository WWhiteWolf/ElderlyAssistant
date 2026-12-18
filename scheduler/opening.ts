// The order of work when Memory opens or returns to the foreground.
//
// This file is plain TypeScript. The root housing supplies the phone work and
// the native notice, so Node can prove the order without React Native or Expo.

import { SAVED } from '../constants/saved-names.ts';
import type { ReadingStorage, SavingStorage } from '../modules/phone-storage.ts';

/** The work that belongs to one opening of Memory. */
export interface OpeningWork {
    /**
     * Asks Apple about the purchase and its price, without waiting on the
     * answer. The purchase notice only shows what the ask brought back.
     */
    askApplePurchase: () => void;
    /** Writes the opening on the app's own log and sweeps its old pockets. */
    logOpened: () => Promise<void>;
    /**
     * Reads the typed holiday dates again while the app could not read them,
     * so the alerts set next are set with them once they can be.
     */
    readHolidayDates: () => Promise<void>;
    /** Rolls the day over, then brings the phone reminders up to date. */
    runScheduler: () => Promise<unknown>;
    /** Decides whether there is anything to say and waits for OK when there is. */
    showHealthNotice: () => Promise<void>;
    /** Asks for this year's dates of the ticked holidays that lack one (Options, Step 6). */
    showNewYearNotice: () => Promise<void>;
}

/** Finish all work belonging to one launch or foreground return. */
export async function completeOpening(work: OpeningWork): Promise<void> {
    work.askApplePurchase();
    await work.logOpened();
    await work.readHolidayDates();
    await work.runScheduler();
    await work.showHealthNotice();
    await work.showNewYearNotice();
}

/** True when a banner response opens Memory and must wait for root readiness. */
export function responseWaitsForOpening(
    bodyTap: boolean,
    leavesAppClosedBit?: boolean,
): boolean {
    return bodyTap || leavesAppClosedBit === false;
}

/** What waits behind an opening, and how to tell the one who asked how it went. */
interface Waiter {
    destination: () => void | Promise<void>;
    resolve: () => void;
    reject: (problem: unknown) => void;
}

/** One root-owned opening cycle, and what waits behind it. */
export interface RootOpeningCycle {
    /**
     * Start the one cycle belonging to this launch or foreground return. A
     * launch behind a closed app, for an alert's button, is not in front.
     */
    begin: (work: OpeningWork, inFront?: boolean) => Promise<void>;
    /** Forget the prior cycle when Memory leaves the foreground. */
    prepareForNext: () => void;
    /** Release a banner destination after the current cycle has completed. */
    releaseAfterCurrent: (destination: () => void | Promise<void>) => Promise<void>;
    /**
     * Release something the person has to see: after the current cycle when the
     * app is in front of them, and otherwise after the next one that is.
     */
    releaseInFront: (destination: () => void | Promise<void>) => Promise<void>;
}

/**
 * Keep banner body handling behind the opening cycle that the root already
 * owns. A body response arriving just before the cycle starts waits for it; it
 * never starts another scheduler or notice sequence.
 */
export function rootOpeningCycle(): RootOpeningCycle {
    let current: Promise<void> | null = null;
    let currentIsInFront = false;
    const waitingForAny: Waiter[] = [];
    const waitingForFront: Waiter[] = [];

    const releaseAfter = (
        cycle: Promise<void>,
        destination: () => void | Promise<void>,
    ): Promise<void> => cycle.then(destination);

    const waitIn = (waiting: Waiter[], destination: () => void | Promise<void>): Promise<void> =>
        new Promise<void>((resolve, reject) => {
            waiting.push({ destination, resolve, reject });
        });

    const releaseAll = (waiting: Waiter[], cycle: Promise<void>): void => {
        for (const waiter of waiting.splice(0)) {
            void releaseAfter(cycle, waiter.destination).then(waiter.resolve, waiter.reject);
        }
    };

    return {
        begin: (work, inFront = true) => {
            const cycle = completeOpening(work);
            current = cycle;
            currentIsInFront = inFront;
            releaseAll(waitingForAny, cycle);
            if (inFront) releaseAll(waitingForFront, cycle);
            return cycle;
        },
        prepareForNext: () => {
            current = null;
        },
        releaseAfterCurrent: (destination) =>
            current ? releaseAfter(current, destination) : waitIn(waitingForAny, destination),
        releaseInFront: (destination) =>
            current && currentIsInFront
                ? releaseAfter(current, destination)
                : waitIn(waitingForFront, destination),
    };
}

/**
 * Give every caller the same promise while one native presentation is active.
 *
 * The tracked promise is cleared after success or failure, so a later opening
 * can make a fresh decision.
 */
export function sharePresentation(
    present: () => Promise<void>,
): () => Promise<void> {
    let inFlight: Promise<void> | null = null;

    return () => {
        if (inFlight) return inFlight;

        const run = Promise.resolve().then(present);
        const tracked = run.finally(() => {
            if (inFlight === tracked) inFlight = null;
        });
        inFlight = tracked;
        return tracked;
    };
}

/**
 * Make one persisted response checker for the current app process.
 *
 * The in-memory set closes the small gap while storage is being read. The
 * saved key closes the larger gap after the app has been killed and reopened.
 * A key that cannot be read or saved does not stop the tap: the person tapped,
 * and the tap's own door says so if its work cannot be saved.
 */
export function persistedResponseChecker(
    storage: ReadingStorage & SavingStorage,
): (key: string) => Promise<boolean> {
    const claimed = new Set<string>();

    return async (key: string) => {
        if (claimed.has(key)) return false;
        claimed.add(key);

        const last = await storage.getItem(SAVED.lastBannerTap.name).catch(() => null);
        if (last === key) return false;
        await storage.setItem(SAVED.lastBannerTap.name, key).catch(() => undefined);
        return true;
    };
}
