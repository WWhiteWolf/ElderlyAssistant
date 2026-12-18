import {
    DAILY_SHORT_SNOOZE_MINUTES,
    dailyListSnoozeChoices,
    dailyShortSnoozeLabel,
    dailySnoozeStamp,
} from '../banneractions.ts';
import { assertSame, test } from './runner.ts';

const NOW = new Date(2026, 9, 5, 17, 20, 0, 0).getTime();

export function runDailySnoozeTests(): void {
    test('Daily asks for 1, 5, and 10, then the choices it already had', () => {
        const asked = dailyListSnoozeChoices([15, 30, 60].map((minutes) => ({
            label: `Snooze ${minutes} min`,
            wordCode: 'snooze' as const,
            stampAt: (startsAt: number) => dailySnoozeStamp(startsAt, minutes),
        })));
        assertSame(
            [
                DAILY_SHORT_SNOOZE_MINUTES[0],
                DAILY_SHORT_SNOOZE_MINUTES[1],
                DAILY_SHORT_SNOOZE_MINUTES[2],
                asked.map((one) => one.label),
            ],
            [1, 5, 10, ['Snooze 1 min', 'Snooze 5 min', 'Snooze 10 min', 'Snooze 15 min', 'Snooze 30 min', 'Snooze 60 min']],
            'Daily must ask for 1, 5, 10, and the rest, with no wheel',
        );
    });

    test('A Daily short Snooze adds 1, 5, or 10 minutes to the machine\'s starting moment', () => {
        assertSame(
            [
                dailySnoozeStamp(NOW, 1),
                dailySnoozeStamp(NOW, 5),
                dailySnoozeStamp(NOW, 10),
                dailyShortSnoozeLabel(1),
                dailyShortSnoozeLabel(5),
                dailyShortSnoozeLabel(10),
            ],
            [
                NOW + 1 * 60 * 1000,
                NOW + 5 * 60 * 1000,
                NOW + 10 * 60 * 1000,
                'Snooze 1 min',
                'Snooze 5 min',
                'Snooze 10 min',
            ],
            '1, 5, and 10 must add that much and be named as the rest are',
        );
    });
}
