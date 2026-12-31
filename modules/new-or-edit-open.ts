// Whether New or Edit is open.
//
// New and Edit are finished before anything else; the rule is in
// `docs/designed-implementation.md`, under New and Edit. This is the one
// place that knows whether the page is open, and whatever has to keep out of
// its way asks here: how an alert shows (`alert-showing.ts`), what a tap on an
// alert does (`scheduler/bannertap.ts`), and when the payment notice shows
// (`apple-purchase.ts`). The root housing says which pages are open.
//
// Plain, with no React Native, so the Mac tests load it.

/** The page's own name: the one form, `app/item-edit.tsx`. */
export const NEW_OR_EDIT_PAGE = 'item-edit';

let open = false;

/** What waits for the page to be closed, in the order it was asked. */
const waiting: (() => void)[] = [];

/**
 * Called each time the open pages change, with their names, the top one last.
 * A see-through page leaves the page it was opened over in view behind it, so
 * New or Edit is still open under one.
 */
export function pagesOpenAre(pageNames: string[], seeThroughPages: readonly string[]): void {
    const inView = pageNames.filter((name) => !seeThroughPages.includes(name)).at(-1);
    open = inView === NEW_OR_EDIT_PAGE;
    if (open) return;
    for (const act of waiting.splice(0)) act();
}

/** Whether New or Edit is open. */
export function newOrEditIsOpen(): boolean {
    return open;
}

/**
 * Do something that must not come up over New or Edit: at once when the page
 * is not open, and otherwise as soon as it is closed.
 */
export function onceNewOrEditIsClosed(act: () => void): void {
    if (open) waiting.push(act);
    else act();
}
