import { appClockOffset, appNow, setAppClockOffset } from '../../constants/app-clock.ts';
import { appFiles } from './app-files.ts';
import { assert, assertSame, test } from './runner.ts';

/** The two files allowed to ask the phone's clock: the door itself, and the offset measured from it. */
const ASKS_THE_PHONE = ['constants/app-clock.ts', 'modules/test-clock.ts'];

export function runAppClockTests(): void {
    test("The app's clock is the phone's when nothing has moved it", () => {
        assertSame(appClockOffset(), 0, 'no offset');
        const gap = appNow() - Date.now();
        assert(gap >= 0 && gap < 1000, 'within the same second');
    });

    test("The app's clock runs ahead by the offset, and comes back", () => {
        const day = 24 * 60 * 60 * 1000;
        setAppClockOffset(day);
        const gap = appNow() - Date.now();
        assert(gap >= day && gap < day + 1000, 'a day ahead');
        setAppClockOffset(0);
        assertSame(appClockOffset(), 0, 'back on the phone');
    });

    test("Only the clock asks the phone's clock", () => {
        const asking = Object.entries(appFiles())
            .filter(([place]) => !ASKS_THE_PHONE.includes(place))
            .filter(([, text]) => /\bDate\.now\(\)|new Date\(\s*\)/.test(text))
            .map(([place]) => place);
        assertSame(asking, [], 'everything else asks appNow()');
    });
}
