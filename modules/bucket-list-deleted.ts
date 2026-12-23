// The Bucket List came off the app. Lines of it still saved on a phone are
// deleted on opening, before anything translates the list, and its log with
// them (Patrick). Each deleted line is written in the App's log as the app's
// own deletion. A backup's Bucket List lines are left out by Restore's check,
// which names them before Replace or Merge.
//
// Once nothing is left, it changes nothing, so it runs on every opening and
// does its work once. Nothing here touches storage or the phone.

import type { StoredReminderItem } from './reminder-types.ts';

/** The word Bucket List lines were saved under. The kinds' table has no row for it. */
const BUCKET_LIST_KIND = 'bucketlist';

/** The name the Bucket List page's log was saved under. */
export const BUCKET_LIST_LOG_NAME = 'bucket_list_log';

/** True for a saved line of the Bucket List. */
export function isBucketListLine(item: StoredReminderItem): boolean {
    return item.kind === BUCKET_LIST_KIND;
}

/** The saved list parted: the lines the app keeps, in their order, and the Bucket List's, deleted. */
export function bucketListTakenOff<T extends StoredReminderItem>(items: T[]): { kept: T[]; deleted: T[] } {
    const kept: T[] = [];
    const deleted: T[] = [];
    for (const one of items) {
        if (isBucketListLine(one)) deleted.push(one);
        else kept.push(one);
    }
    return { kept, deleted };
}
