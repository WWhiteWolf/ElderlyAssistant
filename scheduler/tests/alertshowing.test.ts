// An alert stays off the screen while the New or Edit page is in view.

import { alertShowingNow } from '../../modules/alert-showing.ts';
import { pagesOpenAre } from '../../modules/new-or-edit-open.ts';
import { assertSame, test } from './runner.ts';

const SEE_THROUGH = ['holiday-dates', 'where'];

function dropsDownOver(...pages: string[]): boolean {
    pagesOpenAre(pages, SEE_THROUGH);
    return alertShowingNow().shouldShowBanner;
}

export function runAlertShowingTests(): void {
    test('An alert does not drop down over Edit, and does on every other page', () => {
        assertSame(dropsDownOver('home', 'weekly'), true, 'a list page');
        assertSame(dropsDownOver('home', 'weekly', 'item-edit'), false, 'Edit');
        assertSame(dropsDownOver('home', 'weekly'), true, 'the list page again, once Edit is left');
        assertSame(dropsDownOver('home', 'where', 'item-edit'), false, 'New, from the Where? helper');
        assertSame(dropsDownOver('home', 'item-edit', 'weekly'), true, 'a list page opened over Edit');
    });

    test('Holiday Dates opened over Edit keeps alerts off the screen, and over another page does not', () => {
        assertSame(dropsDownOver('home', 'weekly', 'item-edit', 'holiday-dates'), false, 'over Edit');
        assertSame(dropsDownOver('home', 'holiday-dates'), true, 'over Home');
    });

    test('With Edit in view an alert still goes to the list with its sound', () => {
        pagesOpenAre(['home', 'item-edit'], SEE_THROUGH);
        const showing = alertShowingNow();
        pagesOpenAre(['home'], SEE_THROUGH);
        assertSame(showing.shouldShowList, true, 'it is in the list');
        assertSame(showing.shouldPlaySound, true, 'its sound plays');
        // The older setting means dropping down and the list together.
        assertSame(showing.shouldShowAlert, undefined, 'the older setting is not sent');
    });
}
