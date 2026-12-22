// The three Settings times of day: the defaults when nothing is set, and how
// each is saved and read back. Settings writes them here, and the engine and
// the list pages read them here.
//
// Each is saved on the 24-hour clock, "08:00". Once it has been changed, when
// and from what is saved behind it, newest first: "18:00@1797033600000 20:00".
// "Coming up" needs the time an early reminder really sounded at.

import { twentyFourHourTime, type TimeOfDay } from '../constants/dates.ts';
import { SAVED, type SavedNameText } from '../constants/saved-names.ts';
import { savedOrSaid } from '../modules/not-saved.ts';
import type { ReadingStorage, SavingStorage } from '../modules/phone-storage.ts';
import type { ClockTime, ClockTimes } from './leadmoments.ts';

export const DEFAULT_CLOCK_TIMES: ClockTimes = {
    morning: { hour: 8, minute: 0 },
    midday: { hour: 12, minute: 0 },
    evening: { hour: 17, minute: 0 },
};

/** Where each time is saved. */
const CLOCK_TIME_NAMES: Record<keyof ClockTimes, SavedNameText> = {
    morning: SAVED.morningTime.name,
    midday: SAVED.middayTime.name,
    evening: SAVED.eveningTime.name,
};

/** A saved time, or the default when it is missing or not a time. */
function clockTimeFromSaved(raw: string | null, fallback: TimeOfDay): ClockTime {
    return timesInText(raw ?? '') ?? fallback;
}

function timesInText(text: string): ClockTime | undefined {
    const [, hour, minute, at, earlier] = /^(\d+):(\d+)(?:@(\d+) (.+))?/.exec(text) ?? [];
    if (hour === undefined) return undefined;
    const time = { hour: Number(hour), minute: Number(minute) };
    const from = earlier === undefined ? undefined : timesInText(earlier);
    return from === undefined ? time : { ...time, changed: { at: Number(at), from } };
}

function textOfTimes(time: ClockTime): string {
    const clock = twentyFourHourTime(time.hour, time.minute);
    return time.changed === undefined ? clock : `${clock}@${time.changed.at} ${textOfTimes(time.changed.from)}`;
}

/** A Settings time once it is changed to `to`. The same time again is no change. */
export function clockTimeSetTo(from: ClockTime, to: TimeOfDay, now: number): ClockTime {
    if (from.hour === to.hour && from.minute === to.minute) return from;
    return { hour: to.hour, minute: to.minute, changed: { at: now, from } };
}

/** The three times as Settings has them. */
export async function readClockTimes(storage: ReadingStorage): Promise<ClockTimes> {
    return {
        morning: clockTimeFromSaved(await storage.getItem(CLOCK_TIME_NAMES.morning), DEFAULT_CLOCK_TIMES.morning),
        midday: clockTimeFromSaved(await storage.getItem(CLOCK_TIME_NAMES.midday), DEFAULT_CLOCK_TIMES.midday),
        evening: clockTimeFromSaved(await storage.getItem(CLOCK_TIME_NAMES.evening), DEFAULT_CLOCK_TIMES.evening),
    };
}

/** Save one of the three times, changed at `now`. The answer is whether it was saved. */
export function writeClockTime(
    storage: ReadingStorage & SavingStorage,
    which: keyof ClockTimes,
    time: TimeOfDay,
    now: number,
): Promise<boolean> {
    return savedOrSaid(async () => {
        const changed = clockTimeSetTo((await readClockTimes(storage))[which], time, now);
        await storage.setItem(CLOCK_TIME_NAMES[which], textOfTimes(changed));
    }, CLOCK_TIME_NAMES[which]);
}
