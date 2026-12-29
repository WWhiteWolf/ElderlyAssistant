// Tests for a save that fails: what is put back, and what the person is told.

import { SAVED } from '../../constants/saved-names.ts';
import type { AppLine } from '../../modules/app-log.ts';
import { markGuideSeen, readGuideSeen } from '../../modules/guide-seen.ts';
import { createReminderLogs } from '../../modules/history-log.ts';
import { HOME_BADGES, writeHomeArrangement } from '../../modules/home-badges.ts';
import {
    REMINDERS_UNREAD,
    changeNotSaved,
    logLineNotSaved,
    notSavedIsSaidBy,
    savedOrSaid,
    savesAreRecordedBy,
    tapOn,
    withTappedNameAs,
} from '../../modules/not-saved.ts';
import { enteredHolidayDates } from '../../modules/options/holidays/holiday-lists.ts';
import { createTypedDateStore } from '../../modules/options/holidays/holiday-dates.ts';
import { withPutBack, type KeyValueStorage } from '../../modules/phone-storage.ts';
import { createSavedReminderListStore } from '../../modules/reminder-list-storage.ts';
import { SavedListUnread } from '../../modules/saved-list-store.ts';
import { writeUserName } from '../../modules/user-name.ts';
import { writeClockTime } from '../clocktimes.ts';
import { appFiles } from './app-files.ts';
import { itemsRead } from './helpers.ts';
import { assert, assertSame, asyncTest, test } from './runner.ts';
import { savesIn } from './saves-in.ts';

/**
 * A stand-in for the iPhone's storage: a save that fails throws, and the value
 * is still what it hands back until the app is closed.
 */
function iPhoneStorage(initial: Record<string, string> = {}) {
    const onDisk: Record<string, string> = { ...initial };
    const inMemory: Record<string, string> = { ...initial };
    const phone = { refuses: false, saves: 0 };
    const keep = async (change: (where: Record<string, string>) => void) => {
        phone.saves += 1;
        change(inMemory);
        if (phone.refuses) throw new Error('no room');
        change(onDisk);
    };
    const storage: KeyValueStorage = {
        getItem: async (key) => inMemory[key] ?? null,
        setItem: (key, value) => keep((where) => { where[key] = value; }),
        removeItem: (key) => keep((where) => { delete where[key]; }),
    };
    return { storage, onDisk, phone };
}

/** Answers each message in turn, and keeps what was said. */
function answering(...answers: boolean[]): string[] {
    const said: string[] = [];
    notSavedIsSaidBy(async (words) => {
        said.push(words);
        return answers.shift() ?? false;
    });
    return said;
}

/**
 * The functions that save and leave it to the one who asked to say so. Using
 * one of these is a save itself, and is held to the same rule. One that belongs
 * to a store is named with its dot.
 */
const HANDED_ON: Record<string, string[]> = {
    'modules/saved-list-store.ts': ['.change', '.putInPlace'],
    'modules/reminder-list-storage.ts': ['changeSavedReminderItems'],
    'modules/reminder-items.ts': ['changeReminders'],
    'modules/history-log.ts': ['.logTap', '.replaceFrom'],
    'modules/options/holidays/holiday-dates.ts': ['.setLostDatesMark', '.replaceDates'],
    'scheduler/last-rolled-day.ts': ['writeLastRolledDay'],
};

const COMES_AGAIN = 'it simply comes again';
const APP_TRIES_AGAIN = 'the app keeps this for itself, and tries again at the next opening';

/** The functions whose save says nothing here when it fails, and why. */
const APP_LOG_QUIET = 'the app carries on without its log, and nothing the person does is held up';

const QUIET: Record<string, Record<string, string>> = {
    'modules/phone-storage.ts': { withPutBack: 'the storage itself' },
    'modules/backup-restore.ts': { replaceWith: 'the Backup page says what happened' },
    'modules/reminder-items.ts': {
        replaceFromBackup: 'the Backup page says what happened',
        mergeFromBackup: 'the Backup page says what happened',
    },
    'modules/app-log.ts': {
        createAppLog: APP_LOG_QUIET,
        opened: APP_LOG_QUIET,
    },
    'modules/guide-seen.ts': { markGuideSeen: COMES_AGAIN },
    'modules/options/holidays/new-year-notice.ts': { presentNewYearNotice: COMES_AGAIN },
    'scheduler/notice.ts': { presentHealthNotice: COMES_AGAIN },
    'modules/apple-purchase.ts': { writeStanding: 'Apple is asked again' },
    'scheduler/opening.ts': { persistedResponseChecker: 'the tap itself still goes ahead' },
    'modules/history-log.ts': {
        logMissed: 'the missed days are already saved on the reminders',
        mergeFrom: 'the Backup page says what happened',
    },
    'scheduler/scheduler.ts': {
        deleteBucketList: APP_TRIES_AGAIN,
        splitOldBirthYears: APP_TRIES_AGAIN,
        turnOneTimesIntoAppointments: APP_TRIES_AGAIN,
        rollTheDayOver: 'the opening notice says so',
        runCycleReset: APP_TRIES_AGAIN,
        recordMisses: 'the reset itself still goes ahead',
        recordRun: 'it is the record of faults itself',
    },
};

/** The functions of one file that hand a failed save on, by their own names. */
const handedOnBy = (place: string) => (HANDED_ON[place] ?? []).map((name) => name.replace('.', ''));

/** Every save in a file of the app. */
const savesOf = (text: string) => savesIn(text, Object.values(HANDED_ON).flat());

/** The saves in a file that are neither said nor spoken for, by the function each is in. */
function unsaidIn(place: string, text: string): string[] {
    const spokenFor = [...handedOnBy(place), ...Object.keys(QUIET[place] ?? {})];
    return savesOf(text)
        .filter((save) => !save.said && !spokenFor.includes(save.inside))
        .map((save) => save.inside);
}

export async function runNotSavedTests(): Promise<void> {
    // The door's lines are collected here rather than written to the phone.
    const recorded: AppLine[] = [];
    savesAreRecordedBy(async (line) => { recorded.push(line); });

    // First, before anything has handed over how the words are shown.
    await asyncTest('A save that fails before the app can speak waits, and is then said', async () => {
        const asked = savedOrSaid(async () => { throw new Error('no'); }, SAVED.userName.name);
        const said = answering(false);
        assertSame([await asked, said.length], [false, 1], 'not saved, and said once');
    });

    await asyncTest('A save that works says nothing', async () => {
        const said = answering();
        assertSame([await savedOrSaid(async () => {}, SAVED.userName.name), said], [true, []], 'saved, and silent');
    });

    await asyncTest('Try Again does the save again until it works', async () => {
        const said = answering(true, true);
        let tries = 0;
        const saved = await savedOrSaid(async () => {
            tries += 1;
            if (tries < 3) throw new Error('no');
        }, SAVED.userName.name);
        assertSame([saved, tries, said.length], [true, 3, 2], 'saved at the third try');
    });

    await asyncTest('Each try writes its line in the App\'s log', async () => {
        recorded.length = 0;
        answering(true);
        let tries = 0;
        await savedOrSaid(async () => {
            tries += 1;
            if (tries < 2) throw new Error('no room');
        }, SAVED.userName.name, changeNotSaved('Your name'));
        assertSame(
            recorded.map((line) => [line.what, line.which, line.said ?? '', line.problem ?? '']),
            [
                ['not-saved', SAVED.userName.name, 'Your name could not be saved on this phone. Nothing was changed.', 'no room'],
                ['saved', SAVED.userName.name, '', ''],
            ],
            'not saved, with the words shown and what went wrong, then saved',
        );
    });

    await asyncTest('Two that fail together are said one at a time', async () => {
        let up = 0;
        const upTogether: number[] = [];
        notSavedIsSaidBy(async () => {
            up += 1;
            upTogether.push(up);
            await new Promise((done) => setTimeout(done, 1));
            up -= 1;
            return false;
        });
        const fails = () => savedOrSaid(async () => { throw new Error('no'); }, SAVED.userName.name);
        assertSame(await Promise.all([fails(), fails()]), [false, false], 'neither was saved');
        assertSame(upTogether, [1, 1], 'the second waits for the first to be answered');
    });

    test('The words say what was not saved', () => {
        const noRoom = new Error('no room');
        assertSame(changeNotSaved()(noRoom), 'Your change could not be saved on this phone. Nothing was changed.', 'on a page');
        assertSame(
            changeNotSaved(tapOn('Done', 'Pills'))(noRoom),
            'Done on "Pills" could not be saved on this phone. Nothing was changed.',
            'on an alert',
        );
        assertSame(
            changeNotSaved()(new SavedListUnread(SAVED.reminderList.name)),
            `Your change could not be saved. ${REMINDERS_UNREAD}`,
            'reminders that cannot be read have a way back',
        );
        assertSame(
            changeNotSaved()(new SavedListUnread(SAVED.dailyLog.name)),
            'Your change could not be saved on this phone. Nothing was changed.',
            'a log that cannot be read is not brought back by a backup',
        );
        assertSame(
            logLineNotSaved(tapOn('Skip', 'Pills'))(noRoom),
            'Skip on "Pills" was saved, but its line could not be added to the log.',
            'only the log line',
        );
    });

    await asyncTest('After a save that fails, what was there is what is read', async () => {
        const { storage, onDisk, phone } = iPhoneStorage({ name: 'Pat' });
        const app = withPutBack(storage);
        phone.refuses = true;
        const failed = await Promise.allSettled([app.setItem('name', 'Sam'), app.setItem('new', 'x'), app.removeItem('name')]);
        assertSame(failed.map((one) => one.status), ['rejected', 'rejected', 'rejected'], 'each one is told');
        assertSame([await app.getItem('name'), await app.getItem('new')], ['Pat', null], 'as it was');
        assertSame(onDisk, { name: 'Pat' }, 'and so is the phone');
    });

    await asyncTest('A read waits for a failed save to be put back', async () => {
        const { storage, phone } = iPhoneStorage({ name: 'Pat' });
        const app = withPutBack(storage);
        phone.refuses = true;
        const save = app.setItem('name', 'Sam').catch(() => undefined);
        assertSame(await app.getItem('name'), 'Pat', 'never the one that was not saved');
        await save;
    });

    await asyncTest('What cannot be read can still be saved over', async () => {
        const saved: string[] = [];
        const app = withPutBack({
            getItem: async () => { throw new Error('unreadable'); },
            setItem: async (_key, value) => { saved.push(value); },
            removeItem: async () => {},
        });
        await app.setItem('list', '[]');
        assertSame(saved, ['[]'], 'as Replace needs');
    });

    await asyncTest('A change to the list that fails leaves the list as it was, and Try Again makes it once', async () => {
        const { storage, phone } = iPhoneStorage({ [SAVED.reminderList.name]: '[]' });
        const list = createSavedReminderListStore(withPutBack(storage));
        phone.refuses = true;
        const said: number[] = [];
        notSavedIsSaidBy(async () => {
            said.push(itemsRead(await list.read()).length);
            phone.refuses = false;
            return true;
        });
        const saved = await savedOrSaid(() => list.change((items) => [...items, { id: 'a', kind: 'daily', label: 'Pills' }]), SAVED.reminderList.name);
        assertSame([saved, said, itemsRead(await list.read()).length], [true, [0], 1], 'none while it is said, then one');
    });

    await asyncTest('Each thing the person saves says so when it fails', async () => {
        const { storage, onDisk, phone } = iPhoneStorage();
        const app = withPutBack(storage);
        const logs = createReminderLogs(app);
        const typed = createTypedDateStore(app);
        phone.refuses = true;
        const saves: [string, () => Promise<boolean>][] = [
            ['the name', () => writeUserName(app, 'Pat')],
            ['a Settings time', () => writeClockTime(app, 'morning', { hour: 7, minute: 0 }, Date.now())],
            ['the Home order', () => writeHomeArrangement(app, HOME_BADGES)],
            ['a holiday date', () => typed.save({ holidayIdText: 'diwali', year: 2027, month: 9, day: 29 })],
            ['taking one away', () => typed.clear('diwali', 2027)],
            ['a log note', () => logs.setNote('daily', 'a', 'note')],
            ['a log line deleted', () => logs.deleteLine('daily', 'a')],
            ['Clear All', () => logs.clear('daily')],
        ];
        const datesBefore = enteredHolidayDates();
        for (const [name, save] of saves) {
            const said = answering(false);
            assertSame([await save(), said], [false, [changeNotSaved()(null)]], name);
        }
        assertSame(onDisk, {}, 'nothing was saved');
        assert(enteredHolidayDates() === datesBefore, 'and the app still has the dates it had');
    });

    await asyncTest('The first pop-up is quiet when its mark cannot be saved', async () => {
        const { storage, phone } = iPhoneStorage();
        phone.refuses = true;
        const said = answering();
        const app = withPutBack(storage);
        assertSame(await readGuideSeen(app), false, 'not seen yet');
        await markGuideSeen(app);
        assertSame(said, [], 'nothing is said');
        assertSame(await readGuideSeen(app), true, 'and it does not come again until the app is started again');
    });

    test('The name a tap\'s words carry is replaced, and words with no name are left', () => {
        const standIn = (name: string) => `<${name.length}>`;
        assertSame(
            [
                withTappedNameAs(changeNotSaved(tapOn('Done', 'Pills'))(null), standIn),
                withTappedNameAs(logLineNotSaved(tapOn('Skip', 'Say "hi" to Ann'))(null), standIn),
                withTappedNameAs(changeNotSaved()(null), standIn),
                withTappedNameAs('One " alone', standIn),
            ],
            [
                'Done on "<5>" could not be saved on this phone. Nothing was changed.',
                'Skip on "<15>" was saved, but its line could not be added to the log.',
                'Your change could not be saved on this phone. Nothing was changed.',
                'One " alone',
            ],
            'the whole name goes, even one that holds a double quote',
        );
    });

    test('Only one file uses the storage library', () => {
        const users = Object.entries(appFiles())
            .filter(([, text]) => /from ['"]@react-native-async-storage/.test(text))
            .map(([place]) => place);
        assertSame(users, ['modules/phone-storage.ts'], 'everything else goes through it');
    });

    test('A page never saves by itself', () => {
        for (const [place, text] of Object.entries(appFiles())) {
            if (!/^(?:app|components)\//.test(place)) continue;
            assertSame(savesOf(text).length, 0, `saves in ${place}`);
            assert(!/reminder-list-storage/.test(text), `${place} goes around the doors for reminders`);
        }
    });

    test('Every save is said, or has a reason to be quiet', () => {
        for (const [place, text] of Object.entries(appFiles())) {
            assertSame(unsaidIn(place, text), [], `saves in ${place} that say nothing when they fail`);
        }
    });

    test('Nothing is on the quiet lists that no longer saves', () => {
        const files = appFiles();
        for (const place of new Set([...Object.keys(HANDED_ON), ...Object.keys(QUIET)])) {
            const saving = savesOf(files[place] ?? '').filter((save) => !save.said).map((save) => save.inside);
            for (const name of [...handedOnBy(place), ...Object.keys(QUIET[place] ?? {})]) assert(saving.includes(name), `${name} in ${place} comes off the list`);
        }
    });

    test('One save outside the message is caught, whatever else the file does', () => {
        const caught = (text: string) => unsaidIn('modules/made-up.ts', text);
        const said = "export const a = () => savedOrSaid(() => storage.setItem('a', '1'));\n";
        assertSame(caught(said), [], 'one that is said');
        assertSame(caught(`${said}export function b() { storage.setItem('b', '1'); }`), ['b'], 'beside one that is said');
        assertSame(caught("export function b() { savedOrSaid(() => other()); logs.logTap(1); }"), ['b'], 'a log line');
        assertSame(
            caught("function keep() { storage.setItem('b', '1'); } export function c() { savedOrSaid(() => keep()); }"),
            [],
            'through a function of its own',
        );
        assertSame(
            caught("function keep() { storage.setItem('b', '1'); } export function c() { savedOrSaid(() => keep()); keep(); }"),
            ['keep'],
            'that is also used outside the message',
        );
        assertSame(caught("// storage.setItem('b')\n"), [], 'a comment is not a save');
    });
}
