// The iPhone free month and the one-time purchase, as plain facts.
// Apple supplies the day and the payment. This file only decides what
// those facts mean. It does not talk to Apple.

import { FREE_MONTH_DAYS, daysLater } from '../constants/dates.ts';

export const FULL_PRODUCT_ID = 'com.molliedog.ElderlyAssistant.full';

/**
 * Off for the real build. Buyers are not locked when Apple gives no day.
 * The picture build had this on, so a missing day used 1 August 2013.
 */
export const PICTURE_BUILD = false;

/** 1 August 2013. Apple's practice store always reports this download day. */
export const PRACTICE_DOWNLOAD_MS = new Date(2013, 7, 1, 0, 0, 0).getTime();

export type AppleStanding = {
    originalPurchaseMs: number | null;
    purchased: boolean;
    /** The price as Apple last gave it, ready to show in that country's own money. */
    displayPrice: string | null;
};

/** Shown until Apple has ever given a price (Patrick). */
export const STARTING_PRICE = '$9.99';

/** The price the notice shows: the last price Apple gave, else $9.99 (Patrick). */
export function priceShown(standing: AppleStanding | null): string {
    return standing?.displayPrice ?? STARTING_PRICE;
}

/** The same clock time, 31 days later: the free month (Patrick). */
export function trialEndsAt(originalPurchaseMs: number): Date {
    return new Date(daysLater(originalPurchaseMs, FREE_MONTH_DAYS));
}

/**
 * Adding and changing wait only on the iPhone, only after the trial
 * is over, and only when the account has not paid.
 * With PICTURE_BUILD off, no answer from Apple is not a reason to lock the app.
 * With it on, a missing day uses 1 August 2013 so the notice can be saved.
 */
export function addingAndChangingWaitsNow(
    onIphone: boolean,
    standing: AppleStanding | null,
    now: Date,
): boolean {
    if (!onIphone) return false;
    if (standing?.purchased) return false;
    let downloadMs = standing?.originalPurchaseMs ?? null;
    if (downloadMs == null && PICTURE_BUILD) downloadMs = PRACTICE_DOWNLOAD_MS;
    if (downloadMs == null) return false;
    return now.getTime() >= trialEndsAt(downloadMs).getTime();
}
