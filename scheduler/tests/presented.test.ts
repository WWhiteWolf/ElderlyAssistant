// Tests for removing banners that have already reached the phone.

import {
    doneItemIdsOf,
    presentedIdentifiersToDismiss,
} from '../presented.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { assertSame, test } from './runner.ts';

const START_OF_TODAY = new Date(2026, 8, 22, 0, 0, 0, 0).getTime();

export function runPresentedTests(): void {
    test('Done today names the items whose banners must stop', () => {
        const now = START_OF_TODAY + 10 * 3_600_000;
        const pill = (id: string, changes: Partial<ReminderItem> = {}): ReminderItem => (
            { id, label: 'Pill', kind: 'daily', hour: 8, minute: 0, ...changes }
        );
        assertSame(
            doneItemIdsOf([
                pill('done', { completed: true, doneAt: START_OF_TODAY + 9 * 3_600_000, doneFor: START_OF_TODAY + 8 * 3_600_000 }),
                pill('yesterday', { completed: true, doneAt: START_OF_TODAY - 3_600_000, doneFor: START_OF_TODAY - 16 * 3_600_000 }),
                pill('open'),
            ], now),
            ['done'],
            'a tick from yesterday must not take down today\'s banner',
        );
    });

    test('Every delivered banner for a Done item is taken down', () => {
        const identifiers = presentedIdentifiersToDismiss(
            [
                { identifier: 'base', deliveredAt: START_OF_TODAY + 1000, itemId: 'done' },
                { identifier: 'delay', deliveredAt: START_OF_TODAY + 2000, itemId: 'done' },
                { identifier: 'other', deliveredAt: START_OF_TODAY + 3000, itemId: 'open' },
            ],
            START_OF_TODAY,
            ['done'],
        );
        assertSame(identifiers, ['base', 'delay'], 'all copies for the Done item must go');
    });

    test('A banner from before today is still taken down', () => {
        const identifiers = presentedIdentifiersToDismiss(
            [
                { identifier: 'old', deliveredAt: START_OF_TODAY - 1, itemId: 'open' },
                { identifier: 'today', deliveredAt: START_OF_TODAY + 1, itemId: 'open' },
            ],
            START_OF_TODAY,
            [],
        );
        assertSame(identifiers, ['old'], 'today’s unfinished banner must stay');
    });
}
