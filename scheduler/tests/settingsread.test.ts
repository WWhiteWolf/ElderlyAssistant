// Tests for what Settings reads: the person's name and the three times. A
// phone that will not hand them over is not the same as none set, so each read
// gives the failure back rather than an answer, and Settings shows its warning.

import { SAVED } from '../../constants/saved-names.ts';
import { readUserName } from '../../modules/user-name.ts';
import type { ReadingStorage } from '../../modules/phone-storage.ts';
import { DEFAULT_CLOCK_TIMES, readClockTimes } from '../clocktimes.ts';
import { memoryStorage } from './helpers.ts';
import { assertSame, asyncTest } from './runner.ts';

/** A phone that will not hand anything over. */
const refusingStorage: ReadingStorage = {
    async getItem() {
        throw new Error('the phone did not answer');
    },
};

/** Whether the read gave the phone's failure back. */
async function failed(read: Promise<unknown>): Promise<boolean> {
    try {
        await read;
        return false;
    } catch {
        return true;
    }
}

export async function runSettingsReadTests(): Promise<void> {
    await asyncTest('A name and times the phone will not hand over are a failure, not the defaults', async () => {
        assertSame(await failed(readUserName(refusingStorage)), true, 'the name read fails');
        assertSame(await failed(readClockTimes(refusingStorage)), true, 'the times read fails');
    });

    await asyncTest('None set is an answer: no name and the app\'s own times', async () => {
        const { storage } = memoryStorage();
        assertSame(await readUserName(storage), null, 'no name');
        assertSame(await readClockTimes(storage), DEFAULT_CLOCK_TIMES, 'the app\'s own times');
    });

    await asyncTest('A saved name and time read back as saved', async () => {
        const { storage } = memoryStorage({
            [SAVED.userName.name]: 'Pat',
            [SAVED.morningTime.name]: '07:15',
        });
        assertSame(await readUserName(storage), 'Pat', 'the name');
        assertSame((await readClockTimes(storage)).morning, { hour: 7, minute: 15 }, 'the morning time');
    });
}
