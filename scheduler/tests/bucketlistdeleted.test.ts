// Tests that the Bucket List's saved lines are deleted with the page: parted
// off the saved list on opening, left out of a backup by Restore's check, and
// its log's name no longer one the app saves under.

import { BUCKET_LIST_LOG_NAME, bucketListTakenOff, isBucketListLine } from '../../modules/bucket-list-deleted.ts';
import type { ReminderItem, StoredReminderItem } from '../../modules/reminder-types.ts';
import { savedNamesWhereBackup } from '../../constants/saved-names.ts';
import { sanitizeCurrentReminderItems } from '../translators/translate.ts';
import { assert, assertSame, test } from './runner.ts';

const pills: ReminderItem = { id: 'd1', kind: 'daily', label: 'Pills', hour: 8, minute: 0 };
const rent: ReminderItem = { id: 'm1', kind: 'monthly', label: 'Rent', year: 2026, month: 11, day: 10, hour: 9, minute: 0 };
const hawaii: StoredReminderItem = { id: 'k1', kind: 'bucketlist', label: 'Hawaii', completed: true, doneAt: 1 };
const paris: StoredReminderItem = { id: 'k2', kind: 'bucketlist', label: 'Paris' };
const bank: StoredReminderItem = { id: 'o1', kind: 'oneTime', label: 'Call the bank', year: 2026, month: 11, day: 8 };

export function runBucketListDeletedTests(): void {
    test('A saved Bucket List line is one by its kind word alone', () => {
        assertSame([hawaii, paris, pills, rent, bank].map(isBucketListLine), [true, true, false, false, false], 'by kind');
    });

    test('The Bucket List lines come off the saved list, and the rest keep their order', () => {
        const parted = bucketListTakenOff([hawaii, pills, paris, rent, bank]);
        assert(parted.kept[0] === pills && parted.kept[1] === rent && parted.kept[2] === bank, 'the rest, as they were');
        assertSame(parted.kept.length, 3, 'three kept');
        assert(parted.deleted[0] === hawaii && parted.deleted[1] === paris, 'the Bucket List lines, done or not');
        assertSame(parted.deleted.length, 2, 'two deleted');
    });

    test('A One Time still saved is kept for its own turn', () => {
        assertSame(bucketListTakenOff([bank]).kept, [bank], 'not this door\'s');
    });

    test('With none saved there is nothing to delete', () => {
        const parted = bucketListTakenOff([pills, rent]);
        assert(parted.kept[0] === pills && parted.kept[1] === rent && parted.deleted.length === 0, 'the list as it was');
    });

    test('A backup holding Bucket List lines restores without them, and they are named', () => {
        const checked = sanitizeCurrentReminderItems([pills, hawaii, paris], 0);
        assertSame(checked.kept.map((one) => one.id), ['d1'], 'the rest come in');
        assertSame(checked.leftOut, [hawaii, paris], 'the Bucket List lines are left out, for the Backup page to name');
    });

    test('The Bucket List log is no longer a name the app saves under or a backup carries', () => {
        assertSame(BUCKET_LIST_LOG_NAME, 'bucket_list_log', 'the name the page saved its log under');
        assert(!savedNamesWhereBackup('log').includes(BUCKET_LIST_LOG_NAME), 'not among the logs');
    });
}
