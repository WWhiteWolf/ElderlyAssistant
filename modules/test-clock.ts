// The test clock, for the test clock build: the offset the app's clock runs
// ahead of the phone's, kept on the phone so it survives a close.
//
// The real app has none of this. Its read answers at once, and the Settings
// rows that set the clock are not drawn, so nothing here is ever reached.

import { appClockOffset, setAppClockOffset } from '../constants/app-clock';
import { TEST_CLOCK_BUILD } from '../constants/build-variant';
import { SAVED } from '../constants/saved-names';
import { changeNotSaved, savedOrSaid } from './not-saved';
import { phoneStorage } from './phone-storage';

/** The clock's name, as the Settings rows and the Not Saved pop-up say it. */
export const THE_CLOCK = "The app's clock";

/**
 * Read the saved offset onto the app's clock, before anything draws or asks
 * the time. Over at once in the real app. While the phone will not hand the
 * offset over, the app lives by the phone's clock.
 */
export async function readTestClock(): Promise<void> {
    if (!TEST_CLOCK_BUILD) return;
    try {
        const raw = await phoneStorage.getItem(SAVED.testClockOffset.name);
        const ms = raw === null ? 0 : Number(raw);
        setAppClockOffset(Number.isFinite(ms) && ms > 0 ? ms : 0);
    } catch {
        // The app lives by the phone's clock until the offset can be read.
    }
}

/** How a setting of the clock came out. 'behind' changed nothing. */
export type SetClockOutcome = 'set' | 'behind' | 'notSaved';

/**
 * Run the app's clock from `momentMs`, a moment ahead of the phone's clock.
 * A moment behind it is refused: the phone would sound every alert between
 * the two at once. One that could not be saved is said by the Not Saved
 * pop-up, and the clock is left as it was.
 */
export async function setTestClock(momentMs: number): Promise<SetClockOutcome> {
    const ms = momentMs - Date.now();
    if (ms < 0) return 'behind';
    const saved = await savedOrSaid(
        () => phoneStorage.setItem(SAVED.testClockOffset.name, String(ms)),
        SAVED.testClockOffset.name,
        changeNotSaved(THE_CLOCK),
    );
    if (!saved) return 'notSaved';
    setAppClockOffset(ms);
    return 'set';
}

/** Put the app's clock back onto the phone's. The answer is whether that was saved. */
export async function clearTestClock(): Promise<boolean> {
    const saved = await savedOrSaid(
        () => phoneStorage.removeItem(SAVED.testClockOffset.name),
        SAVED.testClockOffset.name,
        changeNotSaved(THE_CLOCK),
    );
    if (saved) setAppClockOffset(0);
    return saved;
}

/** True while the app's clock runs ahead of the phone's. */
export function testClockSet(): boolean {
    return appClockOffset() !== 0;
}
