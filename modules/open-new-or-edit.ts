// The one way into New and Edit, and what the page is told as it opens.
//
// Every + Add, every tap on a reminder and the Helper come through
// `openNewOrEdit`. After the free month, with the app not paid for, no change
// is allowed, so the page does not open and the payment notice shows instead
// (`apple-purchase.ts`). Once the page is open nothing interrupts it, so the
// payment question is asked here, before it opens, and not on the page.
//
// What the page is told is written here and read back here, by the page
// itself, so the two cannot drift apart.

import { router, useLocalSearchParams } from 'expo-router';
import { addingAndChangingWaits } from './apple-purchase';
import { NEW_OR_EDIT_PAGE } from './new-or-edit-open';
import { YES_PARAM, asParam, isYesParam, kindParamOf } from './page-params';
import type { ReminderKind } from './reminder-types';

/** What the page is told as it opens. */
export interface NewOrEditOpening {
    /** The kind of reminder. */
    kind: ReminderKind;
    /** The reminder to edit. Left out, the page is New. */
    id?: string;
    /** True when the Helper opened it: Save then goes to the reminder's own page. */
    fromHelper?: boolean;
}

/** Open New or Edit, unless adding and changing wait for the purchase. */
export function openNewOrEdit({ kind, id, fromHelper = false }: NewOrEditOpening): void {
    void addingAndChangingWaits().then((waits) => {
        if (waits) return;
        router.push({
            pathname: `/${NEW_OR_EDIT_PAGE}`,
            params: {
                kind,
                ...(id === undefined ? {} : { id }),
                ...(fromHelper ? { viaHelper: YES_PARAM } : {}),
            },
        });
    });
}

/** What the page was told as it opened. */
export function useNewOrEditOpening(): { kind: ReminderKind; id: string | null; fromHelper: boolean } {
    const { id, kind, viaHelper } = useLocalSearchParams<{
        id?: string | string[];
        kind?: string | string[];
        viaHelper?: string | string[];
    }>();
    return {
        kind: kindParamOf(kind),
        id: asParam(id) || null,
        fromHelper: isYesParam(viaHelper),
    };
}
