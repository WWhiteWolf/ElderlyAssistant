import {
    PICTURE_BUILD,
    PRACTICE_DOWNLOAD_MS,
    STARTING_PRICE,
    addingAndChangingWaitsNow,
    priceShown,
    trialEndsAt,
} from '../../modules/purchase-standing.ts';
import { assert, assertSame, test } from './runner.ts';

export function runPurchaseStandingTests(): void {
    test('A trial that starts on 14 March ends on 14 April', () => {
        const start = new Date(2026, 2, 14, 15, 30, 0).getTime();
        const end = trialEndsAt(start);
        assert(end.getFullYear() === 2026, 'The year stays 2026');
        assert(end.getMonth() === 3, 'April is the next month');
        assert(end.getDate() === 14, 'The day stays the 14th');
    });

    test('A trial that starts on 31 January runs 31 days, to 3 March', () => {
        const start = new Date(2026, 0, 31, 9, 0, 0).getTime();
        const end = trialEndsAt(start);
        assert(end.getFullYear() === 2026, 'The year stays 2026');
        assert(end.getMonth() === 2, 'February is too short, so it ends in March');
        assert(end.getDate() === 3, '31 days after 31 January is 3 March');
        assert(end.getHours() === 9, 'The clock time stays nine');
    });

    test('A trial that starts on 1 February runs 31 days, past the end of February', () => {
        const end = trialEndsAt(new Date(2026, 1, 1, 9, 0, 0).getTime());
        assert(end.getMonth() === 2 && end.getDate() === 4, '31 days after 1 February 2026 is 4 March');
    });

    test('Adding and changing stay open during the trial', () => {
        const start = new Date(2026, 2, 14, 15, 0, 0).getTime();
        const during = new Date(2026, 2, 20, 12, 0, 0);
        assert(
            addingAndChangingWaitsNow(true, { originalPurchaseMs: start, purchased: false, displayPrice: null }, during) === false,
            'A day inside the month does not wait',
        );
    });

    test('Adding and changing wait once the trial is over and they have not paid', () => {
        const start = new Date(2026, 2, 14, 15, 0, 0).getTime();
        const after = trialEndsAt(start);
        assert(
            addingAndChangingWaitsNow(true, { originalPurchaseMs: start, purchased: false, displayPrice: null }, after) === true,
            'The trial end is when adding and changing wait',
        );
    });

    test('A purchased account does not wait', () => {
        const start = new Date(2020, 0, 1, 0, 0, 0).getTime();
        const now = new Date(2026, 5, 1, 0, 0, 0);
        assert(
            addingAndChangingWaitsNow(true, { originalPurchaseMs: start, purchased: true, displayPrice: null }, now) === false,
            'Paid means adding and changing work',
        );
    });

    test('The real build stays open when Apple gives no day', () => {
        const now = new Date(2026, 9, 15, 12, 0, 0);
        const end = trialEndsAt(PRACTICE_DOWNLOAD_MS);
        assert(end.getFullYear() === 2013, '1 August 2013 ends in 2013');
        assert(end.getMonth() === 8, 'September is the next month');
        assert(end.getDate() === 1, 'The day stays the 1st');
        assert(PICTURE_BUILD === false, 'The fake date is out of this build');
        assert(
            addingAndChangingWaitsNow(true, null, now) === false,
            'No day on the iPhone stays open',
        );
        assert(
            addingAndChangingWaitsNow(true, { originalPurchaseMs: null, purchased: false, displayPrice: null }, now) === false,
            'A saved standing with no day stays open',
        );
        assert(
            addingAndChangingWaitsNow(false, null, now) === false,
            'The Galaxy stays open',
        );
    });

    test('The notice shows the last price Apple gave', () => {
        assertSame(
            priceShown({ originalPurchaseMs: null, purchased: false, displayPrice: '9,99 €' }),
            '9,99 €',
            'The saved price is the one shown, in that country\'s own money',
        );
    });

    test('The notice shows $9.99 until Apple has ever given a price', () => {
        assertSame(STARTING_PRICE, '$9.99', 'The starting price is $9.99');
        assertSame(
            priceShown({ originalPurchaseMs: null, purchased: false, displayPrice: null }),
            STARTING_PRICE,
            'A standing with no price shows the starting price',
        );
        assertSame(
            priceShown(null),
            STARTING_PRICE,
            'No standing at all shows the starting price',
        );
    });
}
