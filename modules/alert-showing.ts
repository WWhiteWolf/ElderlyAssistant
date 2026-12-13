// How the phone shows an alert that comes due while the app is open.
//
// The rule is in `docs/designed-implementation.md`, under New and Edit. The
// root housing says which pages are open, and hands this file's answer to the
// phone for each alert. How to do the same on Android is not worked out.

import type { NotificationBehavior } from 'expo-notifications';

const EDIT_PAGE = 'item-edit';

let editIsInView = false;

/**
 * Called each time the open pages change, with their names, the top one last.
 * A see-through page leaves the page it was opened over in view behind it.
 */
export function pagesOpenAre(pageNames: string[], seeThroughPages: readonly string[]): void {
    const inView = pageNames.filter((name) => !seeThroughPages.includes(name)).at(-1);
    editIsInView = inView === EDIT_PAGE;
}

/** How the phone shows the alert that is coming due now. */
export function alertShowingNow(): NotificationBehavior {
    return {
        shouldShowBanner: !editIsInView,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    };
}
