// The list of options, by their pages on the Options sheet (Options made
// plug-in).
//
// It is kept apart from `all-options.ts` because the Mac tests cannot open a
// page: if one list held the pages, the tests could not open the list. The
// test that checks the folders and both lists agree reads this file as plain
// text. Every option on the meanings list must have its page here; the
// TypeScript check refuses this file otherwise.

import type { ComponentType } from 'react';
import type { OptionId, OptionValues } from './all-options';
import type { OptionPageProps } from './option-shape';
import HolidaysPage from './holidays/page';
import TimeZonePage from './time-zone/page';
import FlexiblePage from './flexible/page';
import WhenMissedPage from './when-missed/page';
import SameDayNthWeekPage from './same-day-nth-week/page';
import DayOfFirstFullWeekPage from './day-of-first-full-week/page';

const ALL_OPTION_PAGES: { [Id in OptionId]: ComponentType<OptionPageProps<OptionValues[Id]>> } = {
    holidays: HolidaysPage,
    timezone: TimeZonePage,
    flexible: FlexiblePage,
    whenMissed: WhenMissedPage,
    secondThursday: SameDayNthWeekPage,
    wednesdayAfter: DayOfFirstFullWeekPage,
};

/**
 * The pages by option, seen alike, so the sheet can hand any option its own
 * value. A lookup on a fixed table rather than a call: each page is one
 * component made once, and the sheet looks it up while it draws.
 */
export const OPTION_PAGE_BY_ID: Readonly<Record<string, ComponentType<OptionPageProps<unknown>> | undefined>> =
    ALL_OPTION_PAGES as Record<string, ComponentType<OptionPageProps<unknown>> | undefined>;
