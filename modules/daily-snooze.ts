import { pushBackTitleOf } from '../scheduler/banneractions.ts';
import type { PushBackWordCode } from '../scheduler/inputshape.ts';

export const DAILY_SHORT_SNOOZE_MINUTES = [1, 5, 10] as const;

export function dailyShortSnoozeLabel(minutes: number): string {
    return pushBackTitleOf('snooze', `${minutes} min`);
}

export function dailySnoozeStamp(startsAt: number, minutes: number): number {
    return startsAt + minutes * 60 * 1000;
}

export function dailyShortSnoozeChoices(): {
    label: string;
    wordCode: PushBackWordCode;
    stampAt: (startsAt: number) => number;
}[] {
    return DAILY_SHORT_SNOOZE_MINUTES.map((minutes) => ({
        label: dailyShortSnoozeLabel(minutes),
        wordCode: 'snooze' as const,
        stampAt: (startsAt: number) => dailySnoozeStamp(startsAt, minutes),
    }));
}

/** Daily and Birthdays ask for 1, 5, and 10, then the choices they already had. */
export function dailyListSnoozeChoices<T extends { label: string }>(rest: T[]): (
    | { label: string; wordCode: PushBackWordCode; stampAt: (startsAt: number) => number }
    | T
)[] {
    return [...dailyShortSnoozeChoices(), ...rest];
}
