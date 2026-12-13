// A tap on an alert's own words opens the reminder's own page, from what the
// alert carries, so it needs nothing from the saved list.

import { pageOfAlert } from '../../modules/own-page.ts';
import { REMINDER_SOURCE_CODES, reminderSourceOf } from '../translators/translate.ts';
import { assertSame, test } from './runner.ts';

export function runOwnPageTests(): void {
    test('Every alert the app makes opens its own kind’s page, with its row outlined', () => {
        for (const source of REMINDER_SOURCE_CODES) {
            assertSame(
                pageOfAlert({ source, itemId: 'pills' }),
                { pathname: `/${reminderSourceOf(source)?.kind}`, params: { highlight: 'pills' } },
                source,
            );
        }
        assertSame(
            pageOfAlert({ source: 'monthlydelay', itemId: 'pills' }),
            { pathname: '/monthly', params: { highlight: 'pills' } },
            'a pushed-back one opens the page of its kind',
        );
    });

    test('An alert that is not a reminder’s opens nothing', () => {
        assertSame(pageOfAlert(undefined), null, 'it carries nothing');
        assertSame(pageOfAlert({ source: 'weekly' }), null, 'no reminder named');
        assertSame(pageOfAlert({ source: 'somebody else', itemId: 'pills' }), null, 'not one of the app’s');
    });
}
