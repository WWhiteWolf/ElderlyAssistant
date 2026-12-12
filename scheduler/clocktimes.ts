// The three Settings times of day: the defaults when nothing is set, and how
// each is saved and read back. Settings writes them here, and the engine and
// the list pages read them here.
//
// Each is saved on the 24-hour clock, "08:00".

import { twentyFourHourTime } from '../constants/dates.ts';
import { SAVED } from '../constants/saved-names.ts';
import type { ClockTimes, TimeOfDay } from './leadmoments.ts';

export const DEFAULT_CLOCK_TIMES: ClockTimes = {
    morning: { hour: 8, minute: 0 },
    midday: { hour: 12, minute: 0 },
    evening: { hour: 17, minute: 0 },
};

/** Where each time is saved. */
const CLOCK_TIME_NAMES: Record<keyof ClockTimes, string> = {
    morning: SAVED.morningTime.name,
    midday: SAVED.middayTime.name,
    evening: SAVED.eveningTime.name,
};

export interface ClockTimeStorage {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
}

/** A saved time, or the default when it is missing or not a time. */
function clockTimeFromSaved(raw: string | null, fallback: TimeOfDay): TimeOfDay {
    if (!raw) return fallback;
    const [h, m] = raw.split(':');
    const hour = parseInt(h, 10);
    const minute = parseInt(m, 10);
    if (Number.isNaN(hour) || Number.isNaN(minute)) return fallback;
    return { hour, minute };
}

/** The three times as Settings has them. */
export async function readClockTimes(storage: Pick<ClockTimeStorage, 'getItem'>): Promise<ClockTimes> {
    return {
        morning: clockTimeFromSaved(await storage.getItem(CLOCK_TIME_NAMES.morning), DEFAULT_CLOCK_TIMES.morning),
        midday: clockTimeFromSaved(await storage.getItem(CLOCK_TIME_NAMES.midday), DEFAULT_CLOCK_TIMES.midday),
        evening: clockTimeFromSaved(await storage.getItem(CLOCK_TIME_NAMES.evening), DEFAULT_CLOCK_TIMES.evening),
    };
}

/** Save one of the three times. */
export async function writeClockTime(
    storage: Pick<ClockTimeStorage, 'setItem'>,
    which: keyof ClockTimes,
    time: TimeOfDay,
): Promise<void> {
    await storage.setItem(CLOCK_TIME_NAMES[which], twentyFourHourTime(time.hour, time.minute));
}
