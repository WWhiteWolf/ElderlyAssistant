// How the phone shows an alert that comes due while the app is open.
//
// The rule is in `docs/designed-implementation.md`, under New and Edit.
// Whether New or Edit is open is `new-or-edit-open.ts`'s to say; the root
// housing hands this file's answer to the phone for each alert. How to do the
// same on Android is not worked out.

import type { NotificationBehavior } from 'expo-notifications';
import { newOrEditIsOpen } from './new-or-edit-open.ts';

/** How the phone shows the alert that is coming due now. */
export function alertShowingNow(): NotificationBehavior {
    return {
        shouldShowBanner: !newOrEditIsOpen(),
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    };
}
