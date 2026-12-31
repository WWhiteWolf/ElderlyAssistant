// What a tapped banner does.
//
// The root housing only passes the tap along: it hands the tap's plain facts
// here with the doors the work goes through, so Node can prove every step on
// a Mac. Which button exists on which banner is `banneractions.ts`; this file
// is what happens when one is tapped.
//
// While New or Edit is open a tap does nothing, on the banner's words or on
// one of its buttons, and the banner is kept on the phone's list to be acted
// on once the page is closed. Nothing of the tap is carried out later. The
// rule is in `docs/designed-implementation.md`, under New and Edit.

import type { Href } from 'expo-router';
import { appNow } from '../constants/app-clock.ts';
import { appLog } from '../modules/app-log.ts';
import { newOrEditIsOpen } from '../modules/new-or-edit-open.ts';
import { tapOn } from '../modules/not-saved.ts';
import { pageOfAlert } from '../modules/own-page.ts';
import {
    bannerActionOf,
    bannerButtonsCodeOf,
    pushBackStampOf,
    type BannerActionDefinition,
} from './banneractions.ts';
import { responseWaitsForOpening } from './opening.ts';
import type { PushBack, TapPlace } from './shown-on-date.ts';
import { readDueAt, readTrigger } from './types.ts';

/** One tap on a banner, as the root housing hands it over. */
export interface BannerTap {
    /** True for a tap on the banner's own words rather than a button. */
    bodyTapBit: boolean;
    /** The tapped button's code, from the phone. */
    actionCode: string;
    /** The banner's button-set name, as the phone carries it. */
    categoryName?: string;
    /** What the banner carries. */
    carried?: Record<string, unknown>;
    /** The moment the phone delivered the banner. */
    deliveredAt: number;
}

/** The doors a tap acts through, supplied by the root housing. */
export interface BannerTapDoors {
    /**
     * Does something once the opening under way has finished: its rollover,
     * its scheduling and its notice.
     */
    afterOpening: (act: () => void | Promise<void>) => Promise<void>;
    /** Opens a page on top of the one in view. */
    openPage: (page: Href) => void;
    /** Keeps the tapped banner on the phone's list, for a tap that does nothing. */
    keepAlertOnList: () => Promise<void>;
    /** OK on an early reminder is written down, so "Coming up" clears. */
    recordEarlyOk: (
        id: string,
        firedAt: number,
        due: number | null,
        earlyReminderBit: boolean,
        what?: string,
    ) => Promise<void>;
    markReminderDone: (id: string, due: number | null, tap: TapPlace, what?: string) => Promise<void>;
    skipReminder: (id: string, due: number | null, tap: TapPlace, what?: string) => Promise<void>;
    snoozeReminder: (
        id: string,
        push: PushBack,
        due: number | null,
        tap: TapPlace,
        what?: string,
    ) => Promise<unknown>;
}

/** The tapped button's definition, or nothing when it is not one of ours. */
function tapActionOf(tap: BannerTap): BannerActionDefinition | undefined {
    const categoryCode = bannerButtonsCodeOf(tap.categoryName);
    return categoryCode ? bannerActionOf(categoryCode, tap.actionCode) : undefined;
}

/**
 * Whether the tap is one the app registered, and whether it opens Memory and
 * so must wait for the root to be ready. Nothing when it is not one of ours.
 */
export function bannerTapMeaningOf(tap: BannerTap): { opensMemoryBit: boolean } | null {
    if (tap.bodyTapBit) return { opensMemoryBit: true };
    const actionDefinition = tapActionOf(tap);
    if (!actionDefinition) return null;
    return {
        opensMemoryBit: responseWaitsForOpening(false, actionDefinition.leavesAppClosedBit),
    };
}

/**
 * When the banner spoke: the moment the scheduler set it for, which it
 * carries, or else the moment the phone delivered it.
 */
function firedAtOf(tap: BannerTap): number {
    const fires = readTrigger(tap.carried?.fires);
    return fires ? fires.at : tap.deliveredAt;
}

/**
 * Do what the tapped banner asks, through the doors handed in. While New or
 * Edit is open a tap does nothing, and the banner is kept on the phone's list.
 */
export async function bannerTapWork(tap: BannerTap, doors: BannerTapDoors): Promise<void> {
    // A button the app never registered means nothing.
    const actionDefinition = tap.bodyTapBit ? undefined : tapActionOf(tap);
    if (!tap.bodyTapBit && !actionDefinition) return;

    if (newOrEditIsOpen()) {
        await doors.keepAlertOnList();
        return;
    }

    if (actionDefinition) await buttonWork(tap, actionDefinition, doors);
    else await wordsWork(tap, doors);
}

/**
 * A tap on the banner's own words opens the reminder's own page, once the
 * opening under way has finished, or nothing when the banner is not a
 * reminder's.
 */
async function wordsWork(tap: BannerTap, doors: BannerTapDoors): Promise<void> {
    const page = pageOfAlert(tap.carried);
    if (page === null) return;
    await doors.afterOpening(async () => {
        // New or Edit can be opened while the opening is still under way, so
        // it is asked about again at the moment the page would cover it.
        if (newOrEditIsOpen()) await doors.keepAlertOnList();
        else doors.openPage(page);
    });
}

/** A tapped button does its work at once, through its own door. */
async function buttonWork(
    tap: BannerTap,
    actionDefinition: BannerActionDefinition,
    doors: BannerTapDoors,
): Promise<void> {
    const carried = tap.carried;

    // How this tap is named if it cannot be saved.
    const what = typeof carried?.label === 'string'
        ? tapOn(actionDefinition.buttonTitle, carried.label)
        : undefined;

    // The time its banner was sent for, which the banner carries.
    const dueAt = readDueAt(carried?.dueAt);

    // OK acknowledges. On an early reminder it is also written down, so the
    // "Coming up" line clears. Then accepts the shifted last day and changes
    // nothing.
    if (actionDefinition.effectCode === 'acknowledge') {
        const okItemId = carried?.itemId as string | undefined;
        if (okItemId) {
            void appLog.itemLine({
                at: appNow(),
                id: okItemId,
                name: typeof carried?.label === 'string' ? carried.label : '',
                what: 'ok',
                ...(dueAt === null ? {} : { due: dueAt }),
                from: 'alert',
            });
            await doors.recordEarlyOk(
                okItemId,
                firedAtOf(tap),
                dueAt,
                carried?.earlyReminderBit === true,
                what,
            );
        }
        return;
    }
    if (actionDefinition.effectCode === 'keepShiftedDay') return;

    // Each button acts on that time. The door it goes through says whether it
    // is still there to act on: an old banner, or a second tap, changes
    // nothing.
    const itemId = carried?.itemId as string | undefined;
    if (!itemId || dueAt === null) return;

    if (actionDefinition.effectCode === 'done') {
        await doors.markReminderDone(itemId, dueAt, 'alert', what);
        return;
    }

    if (actionDefinition.effectCode === 'skip') {
        await doors.skipReminder(itemId, dueAt, 'alert', what);
        return;
    }

    const calculationCode = actionDefinition.pushBackCalculationCode;
    const wordCode = actionDefinition.pushBackWordCode;
    if (!calculationCode || !wordCode) return;
    await doors.snoozeReminder(itemId, {
        wordCode,
        stampAt: (from, item) => pushBackStampOf(calculationCode, from, item),
    }, dueAt, 'alert', what);
}
