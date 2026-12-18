// The one plain catalog for every notification banner action, and the one
// home for every push-back choice: the banner sets' own, and the row's
// page-only short snoozes at the end of this file.
//
// Expo registration, response handling, and the list's Snooze choices all
// read this file. React Native and Expo stay outside it, so Node can prove the
// action sets and their calendar arithmetic without a phone.

import { MONTH_DELAY_DAYS, civilDayAhead, civilDayOf, daysLater, minutesLater, timeOfDayOrNoonOf, timeOn } from '../constants/dates.ts';
import type { PushBackWordCode } from './inputshape.ts';

/** Every action identifier Expo may register and return. */
export type BannerActionCode =
    | 'done'
    | 'ok'
    | 'skip'
    | 'snooze15'
    | 'snooze30'
    | 'snooze60'
    | 'delayday'
    | 'delayweek'
    | 'delaymonth'
    | 'then'
    | 'nextday';

/** What one action means after the housing has found its item. */
export type BannerActionEffectCode =
    | 'acknowledge'
    | 'done'
    | 'skip'
    | 'pushBack'
    | 'keepShiftedDay'
    | 'moveShiftedOccurrenceToNextDay';

/** The one named calculation used to write a pushed-back target stamp. */
export type PushBackCalculationCode =
    | 'after15ElapsedMinutes'
    | 'after30ElapsedMinutes'
    | 'after60ElapsedMinutes'
    | 'after1CalendarDay'
    | 'after7CalendarDays'
    | 'after30CalendarDays'
    | 'nextCalendarDayAtSavedTime';

interface BannerActionDefinitionBase {
    actionCode: BannerActionCode;
    buttonTitle: string;
    /** True when Expo should perform the action without opening Memory. */
    leavesAppClosedBit: boolean;
}

export type BannerActionDefinition =
    | (BannerActionDefinitionBase & {
        effectCode: 'pushBack' | 'moveShiftedOccurrenceToNextDay';
        pushBackCalculationCode: PushBackCalculationCode;
        /** Snooze moves it by minutes and ends at midnight; Delay moves it
         *  by days and stands (Patrick). */
        pushBackWordCode: PushBackWordCode;
    })
    | (BannerActionDefinitionBase & {
        effectCode: Exclude<
            BannerActionEffectCode,
            'pushBack' | 'moveShiftedOccurrenceToNextDay'
        >;
        pushBackCalculationCode?: never;
        pushBackWordCode?: never;
    });

export type PushBackBannerActionDefinition = Extract<
    BannerActionDefinition,
    { pushBackCalculationCode: PushBackCalculationCode }
>;

/**
 * A push-back's name, from its word: "Snooze 15 min", "Delay 1 Day". The
 * alerts and the list's pop-up both read it, so the two never drift apart.
 */
export function pushBackTitleOf(wordCode: PushBackWordCode, amountText: string): string {
    return `${wordCode === 'snooze' ? 'Snooze' : 'Delay'} ${amountText}`;
}

/** One push-back action, its name built from its word. */
function pushBackAction(
    actionCode: BannerActionCode,
    wordCode: PushBackWordCode,
    amountText: string,
    calculationCode: PushBackCalculationCode,
): BannerActionDefinition {
    return {
        actionCode,
        buttonTitle: pushBackTitleOf(wordCode, amountText),
        leavesAppClosedBit: false,
        effectCode: 'pushBack',
        pushBackCalculationCode: calculationCode,
        pushBackWordCode: wordCode,
    };
}

/**
 * Each action's words and meaning, written once even when several button sets
 * include it.
 */
export const BANNER_ACTION_DEFINITIONS: Record<BannerActionCode, BannerActionDefinition> = {
    done: {
        actionCode: 'done',
        buttonTitle: 'Done',
        leavesAppClosedBit: false,
        effectCode: 'done',
    },
    ok: {
        actionCode: 'ok',
        buttonTitle: 'OK',
        leavesAppClosedBit: true,
        effectCode: 'acknowledge',
    },
    skip: {
        actionCode: 'skip',
        buttonTitle: 'Skip',
        leavesAppClosedBit: true,
        effectCode: 'skip',
    },
    snooze15: pushBackAction('snooze15', 'snooze', '15 min', 'after15ElapsedMinutes'),
    snooze30: pushBackAction('snooze30', 'snooze', '30 min', 'after30ElapsedMinutes'),
    snooze60: pushBackAction('snooze60', 'snooze', '60 min', 'after60ElapsedMinutes'),
    delayday: pushBackAction('delayday', 'delay', '1 Day', 'after1CalendarDay'),
    delayweek: pushBackAction('delayweek', 'delay', '1 Week', 'after7CalendarDays'),
    delaymonth: pushBackAction('delaymonth', 'delay', '1 Month', 'after30CalendarDays'),
    then: {
        actionCode: 'then',
        buttonTitle: 'Then',
        leavesAppClosedBit: false,
        effectCode: 'keepShiftedDay',
    },
    nextday: {
        actionCode: 'nextday',
        buttonTitle: 'Next Day',
        leavesAppClosedBit: false,
        effectCode: 'moveShiftedOccurrenceToNextDay',
        pushBackCalculationCode: 'nextCalendarDayAtSavedTime',
        // A move to the next day, so it stands as a Delay does.
        pushBackWordCode: 'delay',
    },
};

/**
 * Every button set and its buttons, written once. Each name here is a
 * category the housing registers on the phone at launch, in
 * `app/_layout.tsx`, and the names are the only ones a reminder can ask for:
 * a banner naming a category the phone does not know shows no buttons at
 * all, and that has bitten this app before.
 */
const BUTTON_SETS = {
    routineactions: ['done', 'ok', 'skip', 'snooze15', 'snooze30', 'snooze60'],
    weeklyactions: ['done', 'ok', 'skip', 'snooze15', 'snooze30', 'snooze60', 'delayday'],
    cadenceactions: ['done', 'delayday', 'delayweek', 'delaymonth'],
    okonly: ['ok'],
    birthdayactions: ['done', 'ok', 'snooze15', 'snooze30', 'snooze60'],
    shifteddayactions: ['then', 'nextday'],
} satisfies Record<string, readonly BannerActionCode[]>;

/** Which registered set of banner buttons a reminder carries: one of the names above. */
export type BannerButtonsCode = keyof typeof BUTTON_SETS;

/** The button sets, each read as a list of any action. */
export const BANNER_ACTION_CATALOG: Record<BannerButtonsCode, readonly BannerActionCode[]> = BUTTON_SETS;

/**
 * The set every early reminder carries, on every kind: OK alone, meaning
 * "I've seen it" (Patrick). An early reminder is early for the reminder's
 * own day, so a day moved for a missing day does not change its buttons.
 */
export const EARLY_REMINDER_BUTTONS_CODE: BannerButtonsCode = 'okonly';

/** Every complete button-set code, in the catalog's registration order. */
export function bannerButtonsCodes(): BannerButtonsCode[] {
    return Object.keys(BANNER_ACTION_CATALOG) as BannerButtonsCode[];
}

/** The full definitions for one complete button set. */
export function bannerActionsOf(code: BannerButtonsCode): BannerActionDefinition[] {
    return BANNER_ACTION_CATALOG[code].map(
        (actionCode) => BANNER_ACTION_DEFINITIONS[actionCode],
    );
}

/**
 * The categories the phone holds that are no longer ours: a set renamed or
 * taken out. The housing asks the phone to forget them, so a set never
 * outlives its name.
 */
export function retiredButtonsCodesOf(held: readonly string[]): string[] {
    return held.filter((code) => bannerButtonsCodeOf(code) === undefined);
}

/** A category code received from the phone, when it is one of ours. */
export function bannerButtonsCodeOf(value: unknown): BannerButtonsCode | undefined {
    if (
        typeof value === 'string'
        && Object.prototype.hasOwnProperty.call(BANNER_ACTION_CATALOG, value)
    ) {
        return value as BannerButtonsCode;
    }
    return undefined;
}

/**
 * Find an action only inside the category that the notification actually
 * carried. An action copied from another category is not accepted.
 */
export function bannerActionOf(
    categoryCode: BannerButtonsCode,
    actionValue: unknown,
): BannerActionDefinition | undefined {
    if (typeof actionValue !== 'string') return undefined;
    const actionCode = actionValue as BannerActionCode;
    if (!BANNER_ACTION_CATALOG[categoryCode].includes(actionCode)) return undefined;
    return BANNER_ACTION_DEFINITIONS[actionCode];
}

/** The push-back actions in one set, in their visible order. */
export function pushBackActionsOf(
    categoryCode: BannerButtonsCode,
): PushBackBannerActionDefinition[] {
    return bannerActionsOf(categoryCode).filter(
        (action): action is PushBackBannerActionDefinition =>
            action.effectCode === 'pushBack'
            || action.effectCode === 'moveShiftedOccurrenceToNextDay',
    );
}

/** The saved clock fields needed by Next Day's different calculation. */
export interface SavedBannerClock {
    hour?: number | null;
    minute?: number | null;
}

/**
 * One choice in the Snooze pop-up: a Snooze or Delay with its name. The
 * banner sets' choices and the row's short snoozes come in this one shape.
 * The reminder's own facts are bound in when a choice is made, so the save
 * hands only the moment it was tapped.
 */
export interface PushBackChoice {
    label: string;
    wordCode: PushBackWordCode;
    stampAt: (from: number) => number;
}

/**
 * Calculate one pushed-back target. Elapsed minutes stay elapsed. Delay 1
 * Day, 1 Week and 1 Month count calendar days at the same time of day; the
 * month is 30 days (Patrick). Next Day deliberately resets the clock to the
 * item's saved hour and minute.
 */
export function pushBackStampOf(
    code: PushBackCalculationCode,
    now: number,
    item: SavedBannerClock = {},
): number {
    if (code === 'after15ElapsedMinutes') return minutesLater(now, 15);
    if (code === 'after30ElapsedMinutes') return minutesLater(now, 30);
    if (code === 'after60ElapsedMinutes') return minutesLater(now, 60);

    if (code === 'after1CalendarDay') return daysLater(now, 1);
    if (code === 'after7CalendarDays') return daysLater(now, 7);
    if (code === 'after30CalendarDays') return daysLater(now, MONTH_DELAY_DAYS);
    const { hour, minute } = timeOfDayOrNoonOf(item);
    return timeOn(civilDayAhead(civilDayOf(now), 1), hour, minute);
}

/** The page-facing push-back choices for one banner set, from the same action definitions as its banner. */
export function pushBackChoicesOf(
    categoryCode: BannerButtonsCode,
    item: SavedBannerClock,
): PushBackChoice[] {
    return pushBackActionsOf(categoryCode).map((action) => ({
        label: action.buttonTitle,
        wordCode: action.pushBackWordCode,
        stampAt: (now) => pushBackStampOf(action.pushBackCalculationCode, now, item),
    }));
}

// ---------------------------------------------------------------------------
// The row's own short snoozes
// ---------------------------------------------------------------------------
// Daily and Birthdays ask for 1, 5 and 10 minutes first on the row's Snooze
// pop-up; the kinds' table says which. They are page choices only: the banner
// button sets keep 15, 30 and 60, so these carry no action code.

export const DAILY_SHORT_SNOOZE_MINUTES = [1, 5, 10] as const;

export function dailyShortSnoozeLabel(minutes: number): string {
    return pushBackTitleOf('snooze', `${minutes} min`);
}

export function dailySnoozeStamp(startsAt: number, minutes: number): number {
    return minutesLater(startsAt, minutes);
}

export function dailyShortSnoozeChoices(): PushBackChoice[] {
    return DAILY_SHORT_SNOOZE_MINUTES.map((minutes) => ({
        label: dailyShortSnoozeLabel(minutes),
        wordCode: 'snooze' as const,
        stampAt: (startsAt: number) => dailySnoozeStamp(startsAt, minutes),
    }));
}

/** Daily and Birthdays ask for 1, 5, and 10, then the choices they already had. */
export function dailyListSnoozeChoices(rest: PushBackChoice[]): PushBackChoice[] {
    return [...dailyShortSnoozeChoices(), ...rest];
}
