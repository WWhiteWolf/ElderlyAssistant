// Tests for the one plain catalog shared by banner registration, banner
// responses, and the list's Snooze choices.

import {
    BANNER_ACTION_CATALOG,
    BANNER_ACTION_DEFINITIONS,
    bannerActionOf,
    bannerActionsOf,
    bannerButtonsCodes,
    pushBackActionsOf,
    pushBackChoicesOf,
    pushBackStampOf,
    retiredButtonsCodesOf,
} from '../banneractions.ts';
import { assert, assertSame, test } from './runner.ts';

const NOW = new Date(2026, 0, 15, 10, 20, 0, 0).getTime();
const CLOCK = { hour: 8, minute: 45 };

export function runBannerActionTests(): void {
    test('Every banner button code has exactly one catalog row', () => {
        const codes = bannerButtonsCodes();
        assertSame(
            codes,
            [
                'routineactions',
                'weeklyactions',
                'cadenceactions',
                'okonly',
                'birthdayactions',
                'shifteddayactions',
            ],
            'all six complete sets are present',
        );
        assertSame(new Set(codes).size, codes.length, 'no button set is described twice');
        assertSame(
            Object.keys(BANNER_ACTION_CATALOG).length,
            codes.length,
            'registration walks every catalog row',
        );
    });

    test('A set the phone still holds under an old name is to be forgotten', () => {
        assertSame(
            retiredButtonsCodesOf(['routineactions', 'appointmentsok', 'okonly', 'appointmentactions', 'birthdayactions']),
            ['appointmentsok', 'appointmentactions'],
            'only the names no longer in the catalog',
        );
        assertSame(retiredButtonsCodesOf(bannerButtonsCodes()), [], 'every name of ours is kept');
    });

    test('Every action code has one matching definition', () => {
        for (const [actionCode, definition] of Object.entries(BANNER_ACTION_DEFINITIONS)) {
            assertSame(definition.actionCode, actionCode, 'the definition carries its own code');
        }
    });

    test('A Birthday at its own time has no Skip action', () => {
        assert(
            !bannerActionsOf('birthdayactions').some((action) => action.actionCode === 'skip'),
            'the alert at the birthday itself offers no Skip',
        );
    });

    test('A Birthday at its own time has Done, OK and the snoozes; an early reminder, OK alone', () => {
        assertSame(
            BANNER_ACTION_CATALOG.birthdayactions,
            ['done', 'ok', 'snooze15', 'snooze30', 'snooze60'],
            'the alert at the birthday itself',
        );
        assertSame(BANNER_ACTION_CATALOG.okonly, ['ok'], 'an early reminder');
    });

    test('Daily and Weekly still have Skip', () => {
        assert(
            bannerActionsOf('routineactions').some((action) => action.actionCode === 'skip'),
            'Daily keeps Skip',
        );
        assert(
            bannerActionsOf('weeklyactions').some((action) => action.actionCode === 'skip'),
            'Weekly keeps Skip',
        );
    });

    test('Only the actions meant to leave Memory closed say so', () => {
        assertSame(
            [
                BANNER_ACTION_DEFINITIONS.ok.leavesAppClosedBit,
                BANNER_ACTION_DEFINITIONS.skip.leavesAppClosedBit,
                BANNER_ACTION_DEFINITIONS.done.leavesAppClosedBit,
                BANNER_ACTION_DEFINITIONS.snooze15.leavesAppClosedBit,
            ],
            [true, true, false, false],
            'OK and Skip stay closed; Done and Delay open the app',
        );
    });

    test('An action is accepted only from its notification category', () => {
        assertSame(
            bannerActionOf('birthdayactions', 'skip'),
            undefined,
            'a stale Daily Skip cannot act on a Birthday',
        );
        assertSame(
            bannerActionOf('shifteddayactions', 'nextday')?.effectCode,
            'moveShiftedOccurrenceToNextDay',
            'Next Day keeps its different effect',
        );
    });

    test('Elapsed-minute and calendar push-back calculations keep their meanings', () => {
        assertSame(
            [
                pushBackStampOf('after15ElapsedMinutes', NOW, CLOCK),
                pushBackStampOf('after30ElapsedMinutes', NOW, CLOCK),
                pushBackStampOf('after60ElapsedMinutes', NOW, CLOCK),
                pushBackStampOf('after1CalendarDay', NOW, CLOCK),
                pushBackStampOf('after7CalendarDays', NOW, CLOCK),
                pushBackStampOf('after30CalendarDays', NOW, CLOCK),
            ],
            [
                NOW + 15 * 60 * 1000,
                NOW + 30 * 60 * 1000,
                NOW + 60 * 60 * 1000,
                new Date(2026, 0, 16, 10, 20, 0, 0).getTime(),
                new Date(2026, 0, 22, 10, 20, 0, 0).getTime(),
                new Date(2026, 1, 14, 10, 20, 0, 0).getTime(),
            ],
            'minutes are elapsed time; a day, a week and a 30-day month are calendar days',
        );
    });

    test('Delay 1 Month is 30 days at the end of a month too', () => {
        const delayed = [[0, 29], [0, 30], [0, 31], [2, 31], [11, 31]].map(([month, day]) =>
            pushBackStampOf('after30CalendarDays', new Date(2026, month, day, 9, 0).getTime(), CLOCK));
        assertSame(delayed, [
            new Date(2026, 1, 28, 9, 0).getTime(),
            new Date(2026, 2, 1, 9, 0).getTime(),
            new Date(2026, 2, 2, 9, 0).getTime(),
            new Date(2026, 3, 30, 9, 0).getTime(),
            new Date(2027, 0, 30, 9, 0).getTime(),
        ], 'expected 30 days later each time, at the same time of day');
    });

    test('Delay 1 Month keeps the time of day across a clock change', () => {
        // Tapped 20 February 2026 at nine; the clocks move on 8 March.
        const later = new Date(pushBackStampOf('after30CalendarDays', new Date(2026, 1, 20, 9, 0).getTime(), CLOCK));
        assertSame([later.getMonth(), later.getDate(), later.getHours(), later.getMinutes()], [2, 22, 9, 0], 'expected 22 March at nine');
    });

    test('Next Day uses tomorrow at the item clock instead of tap time', () => {
        assertSame(
            pushBackStampOf('nextCalendarDayAtSavedTime', NOW, CLOCK),
            new Date(2026, 0, 16, 8, 45, 0, 0).getTime(),
            'the shifted occurrence keeps the item time',
        );
    });

    test('Page choices and banner actions use the same push-back definitions', () => {
        for (const categoryCode of bannerButtonsCodes()) {
            const choices = pushBackChoicesOf(categoryCode, CLOCK);
            const actions = pushBackActionsOf(categoryCode);
            assertSame(
                choices.map((choice) => [
                    choice.actionCode,
                    choice.buttonTitle,
                    choice.stampAt(NOW),
                ]),
                actions.map((action) => [
                    action.actionCode,
                    action.buttonTitle,
                    pushBackStampOf(action.pushBackCalculationCode, NOW, CLOCK),
                ]),
                `${categoryCode} reads one set of titles and calculations`,
            );
        }
    });

}
