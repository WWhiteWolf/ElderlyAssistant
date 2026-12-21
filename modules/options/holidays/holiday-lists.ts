// The holidays a reminder can move for, and how each one's date is found.
//
// The lists are `docs/holidays.md`, and the rules behind them are
// `docs/options.md`. Each holiday says how the app finds its date:
//
// - a set date, or a set weekday such as the third Monday in April;
// - worked out each year: Easter and the days that hang on it, Orthodox
//   Easter, and the four Jewish holidays from the Hebrew calendar's own
//   arithmetic;
// - the six moon holidays, whose date the person types in;
// - a few the sources cannot pin down, which the app fills in only for the
//   years it knows.
//
// Any date that is not set is the person's to edit (Patrick, 178-new). A
// date the person typed wins over the app's own; where the app has no date
// and the person has typed none, the page shows question marks and the
// holiday moves no reminder that year.
//
// A holiday lasting several days is its first day as calendars print it,
// so Rosh Hashanah 2026 is 12 September, not the evening before.
//
// Months count from 0 for January, as JavaScript's dates do. The file reads
// nothing and knows nothing of the phone, so Node tests it.

import {
    civilDayAhead,
    dayThatExistsOn,
    isRealDay,
    nthWeekdayInMonth,
    sameCivilDay,
    weekdayOf,
    type CivilDay,
} from '../../../constants/dates.ts';
import type { CustomHolidayDay, EnteredHolidayDate } from '../../../scheduler/inputshape.ts';

/** Which list a holiday is shown in. */
export type HolidayListCode = 'federal' | 'state' | 'customary' | 'religious';

/**
 * What a place does with one of its set-date days that falls on a weekend
 * (looked up at 177-new; each place's Weekend line in `docs/holidays.md`).
 */
export type WeekendKeepCode =
    /** Saturday is kept on the Friday before, Sunday on the Monday after. */
    | 'fridayOrMonday'
    /** Sunday is kept on the Monday after; Saturday stays. */
    | 'mondayOnly'
    /** The day stays where it falls. */
    | 'notMoved';

/** The days worked out each year. */
export type HolidayFormulaCode =
    | 'easter'
    | 'orthodoxEaster'
    | 'roshHashanah'
    | 'yomKippur'
    | 'passover'
    | 'hanukkah';

/** How a holiday's date is found. */
export type HolidayRule =
    | {
          ruleCode: 'date';
          month: number;
          day: number;
          weekendKeepCode: WeekendKeepCode;
          /**
           * North Carolina: where the Friday before is itself a federal
           * holiday, the day is kept on the Monday after instead.
           */
          mondayWhenFridayTakenBit?: boolean;
      }
    | {
          ruleCode: 'weekday';
          month: number;
          /** 0 for Sunday through 6 for Saturday. */
          weekday: number;
          /** 1 for the first, 4 for the fourth, -1 for the last. */
          nth: number;
          /** Days added after, as the Friday after Thanksgiving. */
          addDayCount?: number;
      }
    | { ruleCode: 'formula'; formulaCode: HolidayFormulaCode; addDayCount?: number }
    | { ruleCode: 'table' }
    | {
          ruleCode: 'partial';
          /** The date in the years the app knows it, otherwise null. */
          knownIn: (year: number) => CivilDay | null;
          weekendKeepCode: WeekendKeepCode;
          /**
           * The years the day is held at all. In any other year it has no
           * date and no question marks, and never asks for one. Left out,
           * the day is held every year.
           */
          heldIn?: (year: number) => boolean;
      };

/** One holiday on the lists. */
export interface Holiday {
    /** Saved on reminders, so it never changes once in use. */
    holidayIdText: string;
    nameText: string;
    listCode: HolidayListCode;
    /** The state's or territory's postal code, on the state lists only. */
    placeCode?: string;
    rule: HolidayRule;
}

function date(
    month: number,
    day: number,
    weekendKeepCode: WeekendKeepCode = 'notMoved',
): HolidayRule {
    return { ruleCode: 'date', month, day, weekendKeepCode };
}

function weekday(month: number, weekdayNumber: number, nth: number, addDayCount?: number): HolidayRule {
    return addDayCount === undefined
        ? { ruleCode: 'weekday', month, weekday: weekdayNumber, nth }
        : { ruleCode: 'weekday', month, weekday: weekdayNumber, nth, addDayCount };
}

function formula(formulaCode: HolidayFormulaCode, addDayCount?: number): HolidayRule {
    return addDayCount === undefined
        ? { ruleCode: 'formula', formulaCode }
        : { ruleCode: 'formula', formulaCode, addDayCount };
}

const TABLE: HolidayRule = { ruleCode: 'table' };

/** A day the sources cannot pin down in any year: always question marks. */
const UNKNOWN: HolidayRule = { ruleCode: 'partial', knownIn: () => null, weekendKeepCode: 'notMoved' };

/**
 * A set date the app knows only in a year it falls on a weekday. In a
 * weekend year it shows question marks until the person types the day it is
 * kept (Patrick, 180-new: Arizona's offices-open days).
 */
function weekdayYearsOnly(month: number, day: number): HolidayRule {
    return {
        ruleCode: 'partial',
        knownIn: (year) => {
            const own = { year, month, day };
            const weekdayNumber = weekdayOf(own);
            return weekdayNumber === 0 || weekdayNumber === 6 ? null : own;
        },
        weekendKeepCode: 'notMoved',
    };
}

/**
 * Delaware's Return Day follows the general election, so it is held only in
 * even years. Then it shows question marks until the person types it; in odd
 * years it does not come up at all (Patrick, 180-new).
 */
const DE_RETURN_DAY: HolidayRule = {
    ruleCode: 'partial',
    knownIn: () => null,
    weekendKeepCode: 'notMoved',
    heldIn: (year) => year % 2 === 0,
};

const JAN = 0, FEB = 1, MAR = 2, APR = 3, MAY = 4, JUN = 5;
const JUL = 6, AUG = 7, SEP = 8, OCT = 9, NOV = 10, DEC = 11;
const SUN = 0, MON = 1, TUE = 2, THU = 4, FRI = 5;

function federal(id: string, nameText: string, rule: HolidayRule): Holiday {
    return { holidayIdText: `federal-${id}`, nameText, listCode: 'federal', rule };
}

function place(placeCode: string, id: string, nameText: string, rule: HolidayRule): Holiday {
    return {
        holidayIdText: `${placeCode.toLowerCase()}-${id}`,
        nameText,
        listCode: 'state',
        placeCode,
        rule,
    };
}

function customary(id: string, nameText: string, rule: HolidayRule): Holiday {
    return { holidayIdText: id, nameText, listCode: 'customary', rule };
}

function religious(id: string, nameText: string, rule: HolidayRule): Holiday {
    return { holidayIdText: id, nameText, listCode: 'religious', rule };
}

/** Election Day: the federal date in even years; question marks in odd ones. */
function electionDayIn(year: number): CivilDay | null {
    if (year % 2 !== 0) {
        return null;
    }
    const firstMonday = nthWeekdayInMonth(year, NOV, MON, 1);
    return firstMonday === null ? null : civilDayAhead({ year, month: NOV, day: firstMonday }, 1);
}

/**
 * South Carolina's Confederate Memorial Day. Its sources give May 10 or the
 * second Monday in May. They agree through 2027 and part from 2028, so from
 * then the date shows question marks (Patrick, 178-new).
 */
function southCarolinaMemorialDayIn(year: number): CivilDay | null {
    return year <= 2027 ? { year, month: MAY, day: 10 } : null;
}

const SC_MEMORIAL_DAY: HolidayRule = {
    ruleCode: 'partial',
    knownIn: southCarolinaMemorialDayIn,
    weekendKeepCode: 'fridayOrMonday',
};

const NC_DAY_AFTER_CHRISTMAS: HolidayRule = {
    ruleCode: 'date',
    month: DEC,
    day: 26,
    weekendKeepCode: 'fridayOrMonday',
    mondayWhenFridayTakenBit: true,
};

/** Every holiday on the lists, in the order `docs/holidays.md` gives them. */
export const HOLIDAYS: readonly Holiday[] = [
    // ---- federal ----
    federal('new-years-day', "New Year's Day", date(JAN, 1, 'fridayOrMonday')),
    federal('mlk-day', 'Martin Luther King Jr. Day', weekday(JAN, MON, 3)),
    federal('washingtons-birthday', "Washington's Birthday", weekday(FEB, MON, 3)),
    federal('memorial-day', 'Memorial Day', weekday(MAY, MON, -1)),
    federal('juneteenth', 'Juneteenth', date(JUN, 19, 'fridayOrMonday')),
    federal('independence-day', 'Independence Day', date(JUL, 4, 'fridayOrMonday')),
    federal('labor-day', 'Labor Day', weekday(SEP, MON, 1)),
    federal('columbus-day', 'Columbus Day', weekday(OCT, MON, 2)),
    federal('veterans-day', 'Veterans Day', date(NOV, 11, 'fridayOrMonday')),
    federal('thanksgiving', 'Thanksgiving', weekday(NOV, THU, 4)),
    federal('christmas', 'Christmas Day', date(DEC, 25, 'fridayOrMonday')),

    // ---- the states ----
    place('AL', 'mardi-gras', 'Mardi Gras (Baldwin and Mobile Counties)', formula('easter', -47)),
    place('AL', 'confederate-memorial-day', 'Confederate Memorial Day', weekday(APR, MON, 4)),
    place('AL', 'jefferson-davis-birthday', "Jefferson Davis' Birthday", weekday(JUN, MON, 1)),
    place('AL', 'rosa-parks-day', 'Rosa Parks Day', date(DEC, 1)),

    place('AK', 'sewards-day', "Seward's Day", weekday(MAR, MON, -1)),
    place('AK', 'alaska-day', 'Alaska Day', date(OCT, 18, 'fridayOrMonday')),

    place('AZ', 'native-american-day', 'Native American Day', weekdayYearsOnly(JUN, 2)),
    place('AZ', 'american-family-day', 'American Family Day', weekday(AUG, SUN, 1)),
    place('AZ', 'navajo-code-talkers-day', 'Navajo Code Talkers Day', weekdayYearsOnly(AUG, 14)),
    place('AZ', 'constitution-commemoration-day', 'Constitution Commemoration Day', weekdayYearsOnly(SEP, 17)),

    place('CA', 'cesar-chavez-day', 'Cesar Chavez Day', date(MAR, 31, 'mondayOnly')),
    place('CA', 'genocide-remembrance-day', 'Genocide Remembrance Day', date(APR, 24)),
    place('CA', 'native-american-day', 'Native American Day', weekday(SEP, FRI, 4)),

    place('CO', 'cabrini-day', 'Frances Xavier Cabrini Day', weekday(OCT, MON, 1)),

    place('CT', 'lincolns-birthday', "Lincoln's Birthday", date(FEB, 12, 'fridayOrMonday')),

    place('DC', 'emancipation-day', 'D.C. Emancipation Day', date(APR, 16, 'fridayOrMonday')),

    place('DE', 'return-day', 'Return Day (Sussex County)', DE_RETURN_DAY),

    place('HI', 'kuhio-day', 'Prince Jonah Kūhiō Kalanianaʻole Day', date(MAR, 26, 'fridayOrMonday')),
    place('HI', 'kamehameha-day', 'King Kamehameha I Day', date(JUN, 11, 'fridayOrMonday')),
    place('HI', 'statehood-day', 'Statehood Day', weekday(AUG, FRI, 3)),

    place('IL', 'lincolns-birthday', "Lincoln's Birthday", date(FEB, 12, 'mondayOnly')),

    place('IN', 'primary-election-day', 'Primary Election Day', UNKNOWN),

    place('LA', 'mardi-gras', 'Mardi Gras', formula('easter', -47)),
    place('LA', 'lundi-gras', 'Lundi Gras', UNKNOWN),

    place('ME', 'patriots-day', "Patriots' Day", weekday(APR, MON, 3)),

    place('MA', 'patriots-day', "Patriots' Day", weekday(APR, MON, 3)),
    place('MA', 'evacuation-day', 'Evacuation Day (Suffolk County)', date(MAR, 17, 'mondayOnly')),
    place('MA', 'bunker-hill-day', 'Bunker Hill Day (Suffolk County)', date(JUN, 17, 'mondayOnly')),

    place('MS', 'confederate-memorial-day', 'Confederate Memorial Day', weekday(APR, MON, -1)),

    place('MO', 'lincolns-birthday', "Lincoln's Birthday", date(FEB, 12, 'fridayOrMonday')),
    place('MO', 'truman-day', 'Truman Day', date(MAY, 8, 'fridayOrMonday')),

    place('NE', 'arbor-day', 'Arbor Day', weekday(APR, FRI, -1)),

    place('NV', 'nevada-day', 'Nevada Day', weekday(OCT, FRI, -1)),

    place('NJ', 'lincolns-birthday', "Lincoln's Birthday", date(FEB, 12)),

    place('NY', 'lincolns-birthday', "Lincoln's Birthday", date(FEB, 12)),

    place('NC', 'day-after-christmas', 'Day after Christmas', NC_DAY_AFTER_CHRISTMAS),

    place('RI', 'victory-day', 'Victory Day', weekday(AUG, MON, 2)),

    place('SC', 'confederate-memorial-day', 'Confederate Memorial Day', SC_MEMORIAL_DAY),
    place('SC', 'day-after-christmas', 'Day after Christmas', date(DEC, 26, 'fridayOrMonday')),

    place('TX', 'day-after-christmas', 'Day after Christmas', date(DEC, 26)),
    place('TX', 'confederate-heroes-day', 'Confederate Heroes Day', date(JAN, 19)),
    place('TX', 'texas-independence-day', 'Texas Independence Day', date(MAR, 2)),
    place('TX', 'san-jacinto-day', 'San Jacinto Day', date(APR, 21)),
    place('TX', 'lbj-day', 'LBJ Day', date(AUG, 27)),
    place('TX', 'cesar-chavez-day', 'Cesar Chavez Day', date(MAR, 31)),

    place('UT', 'pioneer-day', 'Pioneer Day', date(JUL, 24, 'fridayOrMonday')),

    place('VT', 'town-meeting-day', 'Town Meeting Day', weekday(MAR, TUE, 1)),
    place('VT', 'bennington-battle-day', 'Bennington Battle Day', date(AUG, 16, 'fridayOrMonday')),

    place('VA', 'half-day-before-thanksgiving', 'Half day before Thanksgiving', UNKNOWN),

    place('WV', 'west-virginia-day', 'West Virginia Day', date(JUN, 20, 'fridayOrMonday')),
    place('WV', 'primary-election-day', 'Primary Election Day', UNKNOWN),

    // ---- the territories ----
    place('PR', 'three-kings-day', 'Three Kings Day', date(JAN, 6, 'mondayOnly')),
    place('PR', 'american-citizenship-day', 'American Citizenship Day', date(MAR, 2, 'mondayOnly')),
    place('PR', 'emancipation-day', 'Emancipation Day', date(MAR, 22, 'mondayOnly')),
    place('PR', 'holy-thursday', 'Holy Thursday', formula('easter', -3)),
    place('PR', 'constitution-day', 'Constitution Day', date(JUL, 25, 'mondayOnly')),
    place('PR', 'barbosa-birthday', "José Celso Barbosa's Birthday", date(JUL, 27, 'mondayOnly')),
    place('PR', 'discovery-day', 'Discovery of Puerto Rico', date(NOV, 19, 'mondayOnly')),

    place('VI', 'three-kings-day', 'Three Kings Day', date(JAN, 6)),
    place('VI', 'transfer-day', 'Transfer Day', date(MAR, 31)),
    place('VI', 'holy-thursday', 'Holy Thursday', formula('easter', -3)),
    place('VI', 'easter-monday', 'Easter Monday', formula('easter', 1)),
    place('VI', 'emancipation-day', 'Emancipation Day', date(JUL, 3)),
    place('VI', 'liberty-day', 'Liberty Day', date(NOV, 1)),
    place('VI', 'second-day-of-christmas', 'Second Day of Christmas', date(DEC, 26)),

    place('GU', 'heritage-day', 'Guam History and Chamorro Heritage Day', weekday(MAR, MON, 1)),
    place('GU', 'liberation-day', 'Liberation Day', date(JUL, 21, 'fridayOrMonday')),
    place('GU', 'all-souls-day', "All Souls' Day", date(NOV, 2, 'fridayOrMonday')),
    place('GU', 'lady-of-camarin-day', 'Lady of Camarin Day', date(DEC, 8, 'fridayOrMonday')),

    place('MP', 'covenant-day', 'Covenant Day', date(MAR, 24, 'fridayOrMonday')),

    place('AS', 'flag-day', 'Flag Day', date(APR, 17, 'fridayOrMonday')),
    place('AS', 'swains-island-day', 'Swains Island Day', date(MAY, 13, 'fridayOrMonday')),
    place('AS', 'manua-cession-day', "Manu'a Cession Day", date(JUL, 16, 'fridayOrMonday')),
    place('AS', 'white-sunday', 'White Sunday', weekday(OCT, SUN, 2)),

    // ---- customary ----
    customary('christmas-eve', 'Christmas Eve', date(DEC, 24)),
    customary('new-years-eve', "New Year's Eve", date(DEC, 31)),
    customary('day-after-thanksgiving', 'Friday after Thanksgiving', weekday(NOV, THU, 4, 1)),
    customary('halloween', 'Halloween', date(OCT, 31)),
    customary('valentines-day', "Valentine's Day", date(FEB, 14)),
    customary('mothers-day', "Mother's Day", weekday(MAY, SUN, 2)),
    customary('fathers-day', "Father's Day", weekday(JUN, SUN, 3)),
    customary('election-day', 'Election Day', {
        ruleCode: 'partial',
        knownIn: electionDayIn,
        weekendKeepCode: 'notMoved',
    }),

    // ---- religious ----
    religious('good-friday', 'Good Friday', formula('easter', -2)),
    religious('easter', 'Easter', formula('easter')),
    religious('ash-wednesday', 'Ash Wednesday', formula('easter', -46)),
    religious('orthodox-easter', 'Orthodox Easter', formula('orthodoxEaster')),
    religious('orthodox-christmas', 'Orthodox Christmas', date(JAN, 7)),
    religious('rosh-hashanah', 'Rosh Hashanah', formula('roshHashanah')),
    religious('yom-kippur', 'Yom Kippur', formula('yomKippur')),
    religious('passover', 'Passover', formula('passover')),
    religious('hanukkah', 'Hanukkah', formula('hanukkah')),
    religious('ramadan', 'Start of Ramadan', TABLE),
    religious('eid-al-fitr', 'Eid al-Fitr', TABLE),
    religious('eid-al-adha', 'Eid al-Adha', TABLE),
    religious('diwali', 'Diwali', TABLE),
    religious('holi', 'Holi', TABLE),
    religious('lunar-new-year', 'Lunar New Year', TABLE),
    religious('kwanzaa', 'Kwanzaa', date(DEC, 26)),
];

const BY_ID = new Map(HOLIDAYS.map((holiday) => [holiday.holidayIdText, holiday]));

/** The 11 federal holidays, the ones ticked on a reminder saved before the redesign. */
export const FEDERAL_HOLIDAY_IDS: readonly string[] = HOLIDAYS
    .filter((holiday) => holiday.listCode === 'federal')
    .map((holiday) => holiday.holidayIdText);

export function holidayById(holidayIdText: string): Holiday | undefined {
    return BY_ID.get(holidayIdText);
}

/** True when the date is not set, so the person may type their own. */
export function holidayDateIsEditableBit(holiday: Holiday): boolean {
    return holiday.rule.ruleCode !== 'date' && holiday.rule.ruleCode !== 'weekday';
}

/** The holidays whose date the person types in, the ones that follow the moon, in the list's order. */
export function holidaysWithTypedDate(): Holiday[] {
    return HOLIDAYS.filter((one) => one.rule.ruleCode === 'table');
}

/**
 * False in a year the holiday is not held at all, as Delaware's Return Day
 * in an odd year: no date, no question marks, and nothing to ask for.
 */
export function holidayIsHeldIn(holiday: Holiday, year: number): boolean {
    const rule = holiday.rule;
    return rule.ruleCode !== 'partial' || rule.heldIn === undefined || rule.heldIn(year);
}

/**
 * The holiday's date in a year, as the page shows it: the person's typed
 * date where the date is editable and one was typed, otherwise the app's
 * own. Null means question marks, in a year the holiday is held.
 */
export function holidayDateIn(
    holiday: Holiday,
    year: number,
    enteredList: readonly EnteredHolidayDate[] = [],
): CivilDay | null {
    return typedDateIn(holiday, year, enteredList) ?? appDateIn(holiday, year);
}

/**
 * The ticked holidays whose date shows question marks in a year: held that
 * year, with no date from the app and none typed. A reminder cannot be
 * saved while it has one ticked (Patrick, 182-new), and the New Year notice
 * names them. An id the lists do not hold is passed over.
 */
export function tickedHolidaysWithoutDate(
    tickedIdList: readonly string[],
    year: number,
    enteredList: readonly EnteredHolidayDate[] = [],
): Holiday[] {
    const missing: Holiday[] = [];
    for (const id of new Set(tickedIdList)) {
        const holiday = BY_ID.get(id);
        if (
            holiday !== undefined
            && holidayIsHeldIn(holiday, year)
            && holidayDateIn(holiday, year, enteredList) === null
        ) {
            missing.push(holiday);
        }
    }
    return missing;
}

/** The person's typed date for a year, where the date is editable. */
function typedDateIn(
    holiday: Holiday,
    year: number,
    enteredList: readonly EnteredHolidayDate[],
): CivilDay | null {
    if (!holidayDateIsEditableBit(holiday) || !holidayIsHeldIn(holiday, year)) {
        return null;
    }
    const entered = enteredList.find(
        (one) => one.holidayIdText === holiday.holidayIdText && one.year === year,
    );
    return entered === undefined
        ? null
        : { year: entered.year, month: entered.month, day: entered.day };
}

/**
 * The days a holiday counts on in a year: its own date, and the Friday or
 * Monday its place keeps when a set date falls on a weekend. A typed date
 * is taken as it is.
 */
export function keptDaysIn(
    holiday: Holiday,
    year: number,
    enteredList: readonly EnteredHolidayDate[] = [],
): CivilDay[] {
    const typed = typedDateIn(holiday, year, enteredList);
    if (typed !== null) {
        return [typed];
    }
    const own = appDateIn(holiday, year);
    if (own === null) {
        return [];
    }
    const rule = holiday.rule;
    if (rule.ruleCode !== 'date' && rule.ruleCode !== 'partial') {
        return [own];
    }
    const kept = weekendKeptDay(own, rule.weekendKeepCode);
    if (kept === null) {
        return [own];
    }
    if (
        rule.ruleCode === 'date'
        && rule.mondayWhenFridayTakenBit === true
        && weekdayOf(kept) === FRI
        && isFederalHolidayItself(kept)
    ) {
        return [own, civilDayAhead(own, 2)];
    }
    return [own, kept];
}

/** What a reminder has chosen: the fields it carries on its shaped item. */
export interface HolidayChoice {
    chosenHolidayIdList?: readonly string[];
    customHolidayDayList?: readonly CustomHolidayDay[];
    enteredHolidayDateList?: readonly EnteredHolidayDate[];
}

/**
 * The calendar day a day of the person's own stands for in a year: its own
 * date when it has a year and so comes once, or that year's date when it
 * comes every year. A day the month does not have in that year is the
 * month's last, so a February 29 is the 28th in a year without one
 * (Patrick). The move and the Holidays page both place a day of one's own
 * here.
 */
export function ownDayIn(own: Pick<CustomHolidayDay, 'month' | 'day' | 'year'>, year: number): CivilDay {
    return dayThatExistsOn({ year: own.year ?? year, month: own.month, day: own.day });
}

/**
 * Which of this reminder's chosen days fall on a calendar day, by name: a
 * holiday's id, or `custom-0` through `custom-2` for the person's own days.
 * Empty when none does. The names let a move tell the same holiday's kept
 * Friday from another holiday.
 */
export function chosenDaysOn(on: CivilDay, choice: HolidayChoice): string[] {
    const found: string[] = [];
    const entered = choice.enteredHolidayDateList ?? [];
    for (const id of choice.chosenHolidayIdList ?? []) {
        const holiday = BY_ID.get(id);
        if (holiday === undefined) {
            continue;
        }
        // A kept Friday or Monday can cross into the next or last year, as
        // a Saturday New Year's Day kept on the Friday before.
        for (const year of [on.year - 1, on.year, on.year + 1]) {
            if (keptDaysIn(holiday, year, entered).some((kept) => sameCivilDay(kept, on))) {
                found.push(id);
                break;
            }
        }
    }
    (choice.customHolidayDayList ?? []).forEach((custom, index) => {
        if (sameCivilDay(ownDayIn(custom, on.year), on)) {
            found.push(`custom-${index}`);
        }
    });
    return found;
}

// ---- the app's own dates ----

const appDates = new Map<string, CivilDay | null>();

/** The app's own date for a holiday in a year, without any typed date. */
function appDateIn(holiday: Holiday, year: number): CivilDay | null {
    const key = `${holiday.holidayIdText}:${year}`;
    if (appDates.has(key)) {
        return appDates.get(key) ?? null;
    }
    const found = workOutAppDate(holiday.rule, year);
    appDates.set(key, found);
    return found;
}

function workOutAppDate(rule: HolidayRule, year: number): CivilDay | null {
    switch (rule.ruleCode) {
        case 'date':
            return { year, month: rule.month, day: rule.day };
        case 'weekday': {
            const day = nthWeekdayInMonth(year, rule.month, rule.weekday, rule.nth);
            return day === null ? null : civilDayAhead({ year, month: rule.month, day }, rule.addDayCount ?? 0);
        }
        case 'formula':
            return civilDayAhead(formulaDateIn(rule.formulaCode, year), rule.addDayCount ?? 0);
        case 'table':
            return null;
        case 'partial':
            return rule.knownIn(year);
    }
}

function formulaDateIn(code: HolidayFormulaCode, year: number): CivilDay {
    switch (code) {
        case 'easter':
            return easterIn(year);
        case 'orthodoxEaster':
            return orthodoxEasterIn(year);
        case 'roshHashanah':
            return roshHashanahIn(year);
        case 'yomKippur':
            return civilDayAhead(roshHashanahIn(year), 9);
        case 'passover':
            // The first day of Passover is always 163 days before the Rosh
            // Hashanah that follows it.
            return civilDayAhead(roshHashanahIn(year), -163);
        case 'hanukkah':
            return hanukkahIn(year);
    }
}

/** Western Easter, by the Gregorian computus. */
function easterIn(year: number): CivilDay {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const monthNumber = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return { year, month: monthNumber - 1, day };
}

/** Orthodox Easter: the Julian computus, carried onto today's calendar. */
function orthodoxEasterIn(year: number): CivilDay {
    const a = year % 4;
    const b = year % 7;
    const c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const monthNumber = Math.floor((d + e + 114) / 31);
    const day = ((d + e + 114) % 31) + 1;
    const julianLag = Math.floor(year / 100) - Math.floor(year / 400) - 2;
    return civilDayAhead({ year, month: monthNumber - 1, day }, julianLag);
}

// The Hebrew calendar's arithmetic, counted in whole days from a fixed
// starting day. Day 1 is 1 January of the year 1, and 1 January 1970 is
// day 719163.
const HEBREW_EPOCH_DAY = -1373427;
const DAY_OF_1970 = 719163;

function hebrewElapsedDays(hebrewYear: number): number {
    const monthsElapsed = Math.floor((235 * hebrewYear - 234) / 19);
    const partsElapsed = 12084 + 13753 * monthsElapsed;
    const day = monthsElapsed * 29 + Math.floor(partsElapsed / 25920);
    return (3 * (day + 1)) % 7 < 3 ? day + 1 : day;
}

function hebrewYearLengthCorrection(hebrewYear: number): number {
    const before = hebrewElapsedDays(hebrewYear - 1);
    const now = hebrewElapsedDays(hebrewYear);
    const after = hebrewElapsedDays(hebrewYear + 1);
    if (after - now === 356) return 2;
    if (now - before === 382) return 1;
    return 0;
}

/** The fixed day number of 1 Tishrei, Rosh Hashanah, in a Hebrew year. */
function hebrewNewYearDay(hebrewYear: number): number {
    return HEBREW_EPOCH_DAY + hebrewElapsedDays(hebrewYear) + hebrewYearLengthCorrection(hebrewYear);
}

function civilDayOfFixedDay(fixedDay: number): CivilDay {
    return civilDayAhead({ year: 1970, month: 0, day: 1 }, fixedDay - DAY_OF_1970);
}

/** Rosh Hashanah in the autumn of a year on today's calendar. */
function roshHashanahIn(year: number): CivilDay {
    return civilDayOfFixedDay(hebrewNewYearDay(year + 3761));
}

/**
 * The first day of Hanukkah, 25 Kislev, in the Hebrew year that begins
 * that autumn. Tishrei has 30 days; Heshvan has 30 in a full year, one of
 * 355 or 385 days, and 29 otherwise.
 */
function hanukkahIn(year: number): CivilDay {
    const hebrewYear = year + 3761;
    const start = hebrewNewYearDay(hebrewYear);
    const length = hebrewNewYearDay(hebrewYear + 1) - start;
    const heshvan = length % 10 === 5 ? 30 : 29;
    return civilDayOfFixedDay(start + 30 + heshvan + 24);
}

// ---- small calendar helpers ----

function weekendKeptDay(own: CivilDay, code: WeekendKeepCode): CivilDay | null {
    const weekdayNumber = weekdayOf(own);
    if (code === 'notMoved') {
        return null;
    }
    if (weekdayNumber === 0) {
        return civilDayAhead(own, 1);
    }
    if (weekdayNumber === 6 && code === 'fridayOrMonday') {
        return civilDayAhead(own, -1);
    }
    return null;
}

/** A federal holiday's own date, not a kept Friday or Monday. */
function isFederalHolidayItself(on: CivilDay): boolean {
    return HOLIDAYS.some((holiday) => {
        if (holiday.listCode !== 'federal') {
            return false;
        }
        const own = appDateIn(holiday, on.year);
        return own !== null && sameCivilDay(own, on);
    });
}

// ---- the dates the person typed, kept once for the whole app ----

// The app's one copy, in memory. The phone's storage is the record; when it
// is read into this copy, and how saving writes the storage and this copy
// together, is in `holiday-dates.ts`. The
// translator hands this copy to every reminder, so it never waits on
// storage. Whoever shows the dates watches the copy, and is told each time
// it is replaced, so a saved, cleared or restored date shows at once.

/**
 * The typed dates as the app knows them. Until they are read, and while the
 * phone will not hand them over, they are not known, which is not the same as
 * none typed, so the copy then has no dates: the TypeScript check stops
 * whoever uses them before asking whether they are known.
 */
export type TypedDates =
    | { knownBit: true; dates: readonly EnteredHolidayDate[] }
    | { knownBit: false };

// Not known until the first read, so nothing before it takes them as none typed.
let typedDates: TypedDates = { knownBit: false };
const typedDateWatchers = new Set<() => void>();

/** The typed dates the translator hands to every reminder, or not known. */
export function enteredHolidayDates(): TypedDates {
    return typedDates;
}

/**
 * Replace the in-memory copy, after a read or a write of the storage, with
 * dates already kept to those that count (`sanitizeEnteredHolidayDates`).
 */
export function setEnteredHolidayDates(dates: readonly EnteredHolidayDate[]): void {
    replaceTypedDates({ knownBit: true, dates });
}

/** The phone would not hand the typed dates over: the copy is not known until a read works. */
export function setEnteredHolidayDatesUnknown(): void {
    replaceTypedDates({ knownBit: false });
}

function replaceTypedDates(next: TypedDates): void {
    typedDates = next;
    for (const watcher of [...typedDateWatchers]) watcher();
}

/**
 * Be told each time the typed dates are replaced. The answer stops the
 * telling, as a screen does when it closes.
 */
export function watchEnteredHolidayDates(watcher: () => void): () => void {
    typedDateWatchers.add(watcher);
    return () => {
        typedDateWatchers.delete(watcher);
    };
}

/**
 * The words of the button that takes a typed date away, or nothing when no
 * date is typed for the year. Where the app has its own date for the year,
 * the holiday goes back to it; where it has none, back to question marks
 * (Patrick, 188-new reopened).
 */
export function undoTypedDateWords(
    holiday: Holiday,
    year: number,
    enteredList: readonly EnteredHolidayDate[],
): string | undefined {
    if (typedDateIn(holiday, year, enteredList) === null) return undefined;
    return appDateIn(holiday, year) !== null ? "Use the app's date" : 'Clear this date';
}

/**
 * A typed date that can be read: a holiday's id and a day that exists. One
 * that cannot be read is damaged; one that can be read may still no longer
 * count, which `sanitizeEnteredHolidayDates` decides.
 */
export function readableTypedDate(value: unknown): EnteredHolidayDate | undefined {
    if (!value || typeof value !== 'object') {
        return undefined;
    }
    const { holidayIdText, year, month, day } = value as Partial<EnteredHolidayDate>;
    if (
        typeof holidayIdText !== 'string'
        || typeof year !== 'number'
        || typeof month !== 'number'
        || typeof day !== 'number'
        || !isRealDay(year, month, day)
    ) {
        return undefined;
    }
    return { holidayIdText, year, month, day };
}

/**
 * Keep only the typed dates that count: readable, for a holiday whose date is
 * the person's to edit, in a year it is held. One per holiday and year; the
 * later one wins. One that no longer counts, as for a holiday the lists no
 * longer hold, is passed over without a word: it is not damage.
 */
export function sanitizeEnteredHolidayDates(value: unknown): EnteredHolidayDate[] {
    if (!Array.isArray(value)) {
        return [];
    }
    const byKey = new Map<string, EnteredHolidayDate>();
    for (const one of value) {
        const typed = readableTypedDate(one);
        if (typed === undefined) {
            continue;
        }
        const holiday = BY_ID.get(typed.holidayIdText);
        if (
            holiday === undefined
            || !holidayDateIsEditableBit(holiday)
            || !holidayIsHeldIn(holiday, typed.year)
        ) {
            continue;
        }
        byKey.set(`${typed.holidayIdText}:${typed.year}`, typed);
    }
    return [...byKey.values()];
}

/** The list with one holiday's date for one year put in, or replaced. */
export function withEnteredHolidayDate(
    list: readonly EnteredHolidayDate[],
    entered: EnteredHolidayDate,
): EnteredHolidayDate[] {
    return sanitizeEnteredHolidayDates([...list, entered]);
}

/** The list with one holiday's date for one year taken out, back to the app's own. */
export function withoutEnteredHolidayDate(
    list: readonly EnteredHolidayDate[],
    holidayIdText: string,
    year: number,
): EnteredHolidayDate[] {
    return sanitizeEnteredHolidayDates(
        list.filter((one) => one.holidayIdText !== holidayIdText || one.year !== year),
    );
}
