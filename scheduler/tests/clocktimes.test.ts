// Tests for the three Settings times: how each is saved and read back, with
// when it was set and what it was until then.

import { SAVED } from '../../constants/saved-names.ts';
import { DEFAULT_CLOCK_TIMES, readClockTimes, writeClockTime } from '../clocktimes.ts';
import { memoryStorage } from './helpers.ts';
import { assertSame, asyncTest } from './runner.ts';

const EVENING = SAVED.eveningTime.name;
const FIRST = new Date(2026, 11, 1, 9).getTime();
const LATER = new Date(2026, 11, 11, 19).getTime();

async function eveningIn(saved: string | null) {
    return (await readClockTimes(memoryStorage({ [EVENING]: saved }).storage)).evening;
}

export async function runClockTimeTests(): Promise<void> {
    await asyncTest('A Settings time is kept with when it was set and what it was until then', async () => {
        const { storage } = memoryStorage();
        assertSame(await readClockTimes(storage), DEFAULT_CLOCK_TIMES, 'nothing set: the defaults');
        await writeClockTime(storage, 'evening', { hour: 20, minute: 0 }, FIRST);
        await writeClockTime(storage, 'evening', { hour: 18, minute: 30 }, LATER);
        const times = await readClockTimes(storage);
        assertSame(times.evening, {
            hour: 18, minute: 30,
            changed: { at: LATER, from: { hour: 20, minute: 0, changed: { at: FIRST, from: DEFAULT_CLOCK_TIMES.evening } } },
        }, 'both changes, back to the default');
        assertSame([times.morning, times.midday], [DEFAULT_CLOCK_TIMES.morning, DEFAULT_CLOCK_TIMES.midday], 'the others are not touched');
    });

    await asyncTest('The same time saved again is no change', async () => {
        const { storage, store } = memoryStorage();
        await writeClockTime(storage, 'evening', { hour: 20, minute: 0 }, FIRST);
        const saved = store[EVENING];
        assertSame(await writeClockTime(storage, 'evening', { hour: 20, minute: 0 }, LATER), true, 'it says it is saved');
        assertSame(store[EVENING], saved, 'and it keeps when it was first set');
    });

    await asyncTest('A time saved before this reads as it did, and one that is not a time is the default', async () => {
        assertSame(await eveningIn('18:30'), { hour: 18, minute: 30 }, 'a time on its own');
        assertSame(await eveningIn('supper'), DEFAULT_CLOCK_TIMES.evening, 'not a time');
        const { storage } = memoryStorage({ [EVENING]: '18:30' });
        await writeClockTime(storage, 'evening', { hour: 20, minute: 0 }, LATER);
        assertSame(
            (await readClockTimes(storage)).evening,
            { hour: 20, minute: 0, changed: { at: LATER, from: { hour: 18, minute: 30 } } },
            'and it is what the next one was until then',
        );
    });
}
