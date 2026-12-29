// Tests for the file a person sends from Feedback: what is X-ed out, what
// is kept, the name each reminder goes by, and that Restore refuses it.

import { logFileText, xedOut, type LogFileParts, type SendingDetails } from '../../modules/app-log-file.ts';
import type { AppLine, GatheredLog, ItemLine } from '../../modules/app-log.ts';
import { dataInBackupFile } from '../../modules/backup-file.ts';
import { changeNotSaved, logLineNotSaved, tapOn } from '../../modules/not-saved.ts';
import type { ReminderItem } from '../../modules/reminder-types.ts';
import { SAVED } from '../../constants/saved-names.ts';
import { assert, assertSame, test } from './runner.ts';

const NOW = Date.UTC(2026, 11, 29, 17, 0);

const DETAILS: SendingDetails = {
    appVersion: '1.2.0',
    buildNumber: '154',
    phoneModel: 'iPhone 15',
    systemName: 'iOS',
    systemVersion: '27.1',
    minutesFromUtc: -300,
    notifications: { granted: true, status: 'granted' },
};

const walk: ReminderItem = { id: 'walk', kind: 'daily', label: 'Walk', hour: 7, minute: 30 };

const pills: ReminderItem = {
    id: 'pills', kind: 'daily', label: 'Take pills', hour: 9, minute: 0,
    notes: 'With food', whenMissed: 'holdAWhile',
};

const vet: ReminderItem = {
    id: 'vet', kind: 'yearly', label: "Mollie's vet", year: 2027, month: 5, day: 3, hour: 10, minute: 0,
    holidayMove: 'before', holidayState: 'MA', holidayIds: ['independence-day'],
    customHolidays: [{ name: "Mom's day", month: 1, day: 2 }],
    reminders: [{ id: '77', amount: 1, unit: 'days', kind: 'clock', daysBefore: 1, timeOfDay: 'morning' }],
};

const NO_LOG: GatheredLog = { items: {}, app: [] };

/** One month of lines about the reminders, and the app's own lines. */
function logOf(items: ItemLine[], app: AppLine[] = []): GatheredLog {
    return { items: items.length === 0 ? {} : { '2026-12': items }, app };
}

function partsOf(change: Partial<LogFileParts>): LogFileParts {
    return { log: NO_LOG, reminders: [], settings: {}, details: DETAILS, ...change };
}

/** The file, read back as a person on the Mac would read it. */
function fileOf(change: Partial<LogFileParts>) {
    return JSON.parse(logFileText(partsOf(change), NOW)) as {
        type: string;
        madeAt: string;
        details: SendingDetails;
        settings: Record<string, string | null> | null;
        reminders: Record<string, unknown>[] | null;
        log: { items: Record<string, Record<string, unknown>[]>; app: Record<string, unknown>[] };
    };
}

export function runAppLogFileTests(): void {
    test('What the person typed on a reminder is X-ed out, and the app\'s own words are kept', () => {
        const [sent] = fileOf({ reminders: [vet] }).reminders ?? [];
        assertSame(
            [sent.label, sent.customHolidays],
            ['Yearly 1', [{ name: xedOut("Mom's day"), month: 1, day: 2 }]],
            'the name is its stand-in, and the name of a day of their own is X-ed out',
        );
        assertSame(
            [sent.id, sent.kind, sent.holidayMove, sent.holidayState, sent.holidayIds, sent.reminders],
            ['vet', 'yearly', 'before', 'MA', ['independence-day'], vet.reminders],
            'the id, the kind, the Holidays choices and the early reminder are as saved',
        );
        assertSame(
            [sent.year, sent.month, sent.day, sent.hour, sent.minute],
            [2027, 5, 3, 10, 0],
            'the day and the time are as saved',
        );
    });

    test('A note is X-ed out, and says only how long it was', () => {
        const [sent] = fileOf({ reminders: [pills] }).reminders ?? [];
        assertSame(
            [sent.notes, sent.whenMissed, xedOut('With food'), xedOut('x'), xedOut('')],
            ['X-ed out, 9 characters', 'holdAWhile', 'X-ed out, 9 characters', 'X-ed out, 1 character', ''],
            'the note is gone and its answer to If it is missed is kept',
        );
    });

    test('A typed field nobody has named is X-ed out', () => {
        const withNew = { ...walk, doctorName: 'Dr. Adams', inside: { street: '12 Elm', floor: 2 } } as ReminderItem;
        const [sent] = fileOf({ reminders: [withNew] }).reminders ?? [];
        assertSame(
            [sent.doctorName, sent.inside],
            [xedOut('Dr. Adams'), { street: xedOut('12 Elm'), floor: 2 }],
            'text is X-ed out unless its field is said to be the app\'s own',
        );
    });

    test('A reminder goes by its kind and its place on its own page', () => {
        const file = fileOf({ reminders: [walk, vet, pills] });
        assertSame(
            (file.reminders ?? []).map((one) => one.label),
            ['Daily 1', 'Yearly 1', 'Daily 2'],
            'each kind is counted along the saved list',
        );
    });

    test('Every line about a reminder carries the same stand-in, and a made line carries the reminder whole', () => {
        const file = fileOf({
            reminders: [walk, pills],
            log: logOf([
                { at: 1, id: 'pills', kind: 'daily', name: 'Take pills', what: 'made', from: 'page', item: pills },
                { at: 2, id: 'pills', name: 'Take pills', what: 'ok', due: 5, from: 'alert' },
            ], [
                { at: 3, what: 'alert-set', id: 'pills', name: 'Take pills', speaksAt: 9 },
            ]),
        });
        const [made, ok] = file.log.items['2026-12'];
        assertSame(
            [made.name, ok.name, file.log.app[0].name, (made.item as Record<string, unknown>).label],
            ['Daily 2', 'Daily 2', 'Daily 2', 'Daily 2'],
            'one name on the made line, the OK, the alert and the reminder inside the line',
        );
        assertSame(
            [made.item, ok.due, ok.from, file.log.app[0].speaksAt],
            [{ ...pills, label: 'Daily 2', notes: xedOut('With food') }, 5, 'alert', 9],
            'the reminder is whole but for what was typed, and the moments are as written',
        );
    });

    test('A changed line and a deleted line carry the reminder as it was, X-ed out the same way', () => {
        const earlier: ReminderItem = { ...pills, hour: 8, notes: 'Before breakfast' };
        const file = fileOf({
            reminders: [pills],
            log: logOf([
                { at: 1, id: 'pills', kind: 'daily', name: 'Take pills', what: 'changed', from: 'page', item: pills, was: earlier },
                { at: 2, id: 'walk', kind: 'daily', name: 'Walk', what: 'deleted', from: 'page', was: walk },
            ]),
        });
        const [changed, deleted] = file.log.items['2026-12'];
        assertSame(
            [changed.was, deleted.was],
            [
                { ...earlier, label: 'Daily 1', notes: xedOut('Before breakfast') },
                { ...walk, label: 'Daily 2 (deleted)' },
            ],
            'how each was set until then, by the same stand-in as its line',
        );
    });

    test('A reminder no longer on the list is counted after those that are, and says deleted', () => {
        const file = fileOf({
            reminders: [walk],
            log: logOf([
                { at: 1, id: 'old', kind: 'daily', name: 'Old one', what: 'deleted', from: 'page' },
                { at: 2, id: 'bucket', name: 'Someday', what: 'deleted', from: 'app' },
                { at: 3, id: 'old', name: 'Old one', what: 'ok', from: 'alert' },
            ]),
        });
        assertSame(
            file.log.items['2026-12'].map((line) => line.name),
            ['Daily 2 (deleted)', 'Reminder 1 (deleted)', 'Daily 2 (deleted)'],
            'the kind comes from another line about it, or it is called a Reminder',
        );
    });

    test('When the reminders could not be read, the file says so and counts by the log', () => {
        const file = fileOf({
            reminders: null,
            log: logOf([{ at: 1, id: 'pills', kind: 'daily', name: 'Take pills', what: 'done', from: 'page' }]),
        });
        assertSame(
            [file.reminders, file.log.items['2026-12'][0].name],
            [null, 'Daily 1'],
            'an empty place for the reminders, and no line says deleted',
        );
    });

    test('The name inside the words a failed save showed becomes its stand-in', () => {
        const said = changeNotSaved(tapOn('Done', 'Take pills'))(new Error('no room'));
        const logLine = logLineNotSaved(tapOn('Skip', 'Say "hello" to Ann'))(null);
        const file = fileOf({
            reminders: [walk, pills],
            log: logOf([], [
                { at: 1, what: 'not-saved', which: SAVED.reminderList.name, said, problem: 'no room' },
                { at: 2, what: 'not-saved', which: SAVED.dailyLog.name, said: logLine, problem: 'no room' },
                { at: 3, what: 'not-saved', which: SAVED.userName.name, said: changeNotSaved()(null), problem: 'no room' },
            ]),
        });
        assertSame(
            file.log.app.map((line) => line.said),
            [
                'Done on "Daily 2" could not be saved on this phone. Nothing was changed.',
                `Skip on "${xedOut('Say "hello" to Ann')}" was saved, but its line could not be added to the log.`,
                'Your change could not be saved on this phone. Nothing was changed.',
            ],
            'a name the file knows is its stand-in, one it does not is X-ed out whole, and words with no name are as they were',
        );
        assertSame(file.log.app.map((line) => line.which), [SAVED.reminderList.name, SAVED.dailyLog.name, SAVED.userName.name], 'what was being saved is kept');
    });

    test('A name two reminders share is X-ed out plainly where no id says which', () => {
        const twin: ReminderItem = { ...pills, id: 'twin' };
        const file = fileOf({
            reminders: [pills, twin],
            log: logOf([], [{ at: 1, what: 'not-saved', which: SAVED.reminderList.name, said: changeNotSaved(tapOn('Done', 'Take pills'))(null) }]),
        });
        assert(
            (file.log.app[0].said as string).startsWith(`Done on "${xedOut('Take pills')}"`),
            'neither stand-in is guessed',
        );
    });

    test('The storage\'s own words lose a reminder\'s name where it stands as whole words', () => {
        const file = fileOf({
            reminders: [walk, pills],
            log: logOf([], [
                { at: 1, what: 'not-saved', which: SAVED.reminderList.name, said: 'x', problem: 'Could not write Take pills, or Walk; Walkway is full' },
            ]),
        });
        assertSame(
            file.log.app[0].problem,
            'Could not write Daily 2, or Daily 1; Walkway is full',
            'each name is its stand-in, and a longer word that only begins with one is left',
        );
    });

    test('A line\'s own text is kept, and text in a field nobody has named is X-ed out', () => {
        const odd = { at: 1, what: 'fault', which: 'create', remark: 'Typed here' } as AppLine;
        const folder: AppLine = { at: 2, what: 'export-failed', folderProblem: 'No room in Documents/Ann' };
        const file = fileOf({ log: logOf([], [odd, folder]) });
        assertSame(file.log.app[0], { at: 1, what: 'fault', which: 'create', remark: xedOut('Typed here') }, 'what and which are the app\'s own');
        assertSame(
            file.log.app[1],
            { at: 2, what: 'export-failed', folderProblem: xedOut('No room in Documents/Ann') },
            'the words about a folder the person chose may name it, so they are X-ed out',
        );
    });

    test('The person\'s name among the Settings is X-ed out, and the rest are as they stand', () => {
        const file = fileOf({
            settings: {
                [SAVED.userName.name]: 'Patrick',
                [SAVED.theme.name]: 'dark',
                [SAVED.morningTime.name]: '07:15',
                [SAVED.middayTime.name]: null,
                made_up_setting: 'Typed here',
            },
        });
        assertSame(
            file.settings,
            {
                [SAVED.userName.name]: xedOut('Patrick'),
                [SAVED.theme.name]: 'dark',
                [SAVED.morningTime.name]: '07:15',
                [SAVED.middayTime.name]: null,
                made_up_setting: xedOut('Typed here'),
            },
            'a setting is kept only when it says it holds none of the person\'s own words',
        );
        assertSame(fileOf({ settings: null }).settings, null, 'Settings that could not be read leave an empty place');
    });

    test('The details go in as they are handed over, with the moment the file was made', () => {
        const file = fileOf({});
        assertSame([file.details, file.madeAt], [DETAILS, '2026-12-29T17:00:00.000Z'], 'nothing is added or changed');
    });

    test('Restore refuses the file, and making it changes nothing it was handed', () => {
        const parts = partsOf({
            reminders: [pills, vet],
            log: logOf([{ at: 1, id: 'pills', kind: 'daily', name: 'Take pills', what: 'made', from: 'page', item: pills }]),
            settings: { [SAVED.userName.name]: 'Patrick' },
        });
        const before = JSON.stringify(parts);
        const text = logFileText(parts, NOW);
        assertSame(dataInBackupFile(text), 'notOurs', 'it is not a backup, so names X-ed out can never go over real ones');
        assertSame(JSON.stringify(parts), before, 'the log, the reminders and the Settings are as they were');
        assert(!text.includes('Take pills') && !text.includes('Patrick') && !text.includes('With food') && !text.includes("Mom's day"), 'nothing typed is anywhere in the file');
    });

    test('A damaged line goes through without stopping the file', () => {
        const damaged = { items: { '2026-12': [null, 'Typed here', 7] }, app: [null] } as unknown as GatheredLog;
        const file = fileOf({ log: damaged });
        assertSame(
            [file.log.items['2026-12'], file.log.app],
            [[null, xedOut('Typed here'), 7], [null]],
            'what is not a line is carried with its text X-ed out',
        );
    });
}
