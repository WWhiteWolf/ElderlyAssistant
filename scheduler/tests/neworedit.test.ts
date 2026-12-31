// New and Edit are finished before anything else: whether the page is open,
// what waits for it to be closed, and the one door into it.

import { NEW_OR_EDIT_PAGE, newOrEditIsOpen, onceNewOrEditIsClosed, pagesOpenAre } from '../../modules/new-or-edit-open.ts';
import { appFiles } from './app-files.ts';
import { assertSame, test } from './runner.ts';

const SEE_THROUGH = ['holiday-dates', 'helper'];

/** Whether New or Edit is open with these pages open, the top one last. */
function openWith(...pages: string[]): boolean {
    pagesOpenAre(pages, SEE_THROUGH);
    return newOrEditIsOpen();
}

/** The app's files in which a piece of code is found. */
function filesWith(code: RegExp): string[] {
    return Object.entries(appFiles())
        .filter(([, text]) => code.test(text))
        .map(([place]) => place)
        .sort();
}

export function runNewOrEditTests(): void {
    test('New or Edit is open while it is the page in view, and under a see-through page', () => {
        assertSame(openWith('home', 'weekly'), false, 'a list page');
        assertSame(openWith('home', 'weekly', NEW_OR_EDIT_PAGE), true, 'Edit, from a list page');
        assertSame(openWith('home', 'helper', NEW_OR_EDIT_PAGE), true, 'New, from the Helper');
        assertSame(openWith('home', 'weekly', NEW_OR_EDIT_PAGE, 'holiday-dates'), true, 'under Holiday Dates');
        assertSame(openWith('home', 'holiday-dates'), false, 'Holiday Dates over Home');
        assertSame(openWith('home', 'weekly'), false, 'the list page again, once Edit is left');
    });

    test('What must not come up over New or Edit is done at once when the page is not open', () => {
        pagesOpenAre(['home', 'weekly'], SEE_THROUGH);
        let done = 0;
        onceNewOrEditIsClosed(() => { done++; });
        assertSame(done, 1, 'at once');
        pagesOpenAre(['home'], SEE_THROUGH);
        assertSame(done, 1, 'and only the once');
    });

    test('With New or Edit open it waits, and is done once, in order, when the page is closed', () => {
        pagesOpenAre(['home', 'weekly', NEW_OR_EDIT_PAGE], SEE_THROUGH);
        const done: string[] = [];
        onceNewOrEditIsClosed(() => done.push('first'));
        onceNewOrEditIsClosed(() => done.push('second'));
        assertSame(done, [], 'nothing while the page is open');
        pagesOpenAre(['home', 'weekly', NEW_OR_EDIT_PAGE, 'holiday-dates'], SEE_THROUGH);
        assertSame(done, [], 'nor while Holiday Dates is open over it');
        pagesOpenAre(['home', 'weekly', NEW_OR_EDIT_PAGE], SEE_THROUGH);
        assertSame(done, [], 'nor when Holiday Dates is closed again');
        pagesOpenAre(['home', 'weekly'], SEE_THROUGH);
        assertSame(done, ['first', 'second'], 'when the page is closed');
        pagesOpenAre(['home'], SEE_THROUGH);
        assertSame(done, ['first', 'second'], 'and only the once');
    });

    test('Only the one door opens New or Edit', () => {
        assertSame(
            filesWith(/['"`]\/?item-edit['"`]/),
            ['modules/new-or-edit-open.ts'],
            'the page’s name is written in one place',
        );
        assertSame(
            filesWith(/\bNEW_OR_EDIT_PAGE\b/),
            ['modules/new-or-edit-open.ts', 'modules/open-new-or-edit.ts'],
            'and only the door opens the page by it',
        );
    });

    test('The payment question is asked at the door, and no way into New or Edit asks it for itself', () => {
        assertSame(
            filesWith(/\baddingAndChangingWaits\(/),
            ['app/backup.tsx', 'app/item-edit.tsx', 'modules/apple-purchase.ts', 'modules/open-new-or-edit.ts'],
            'Replace and Merge, the form after its Save, and the door',
        );
        assertSame(
            (appFiles()['app/item-edit.tsx'].match(/\baddingAndChangingWaits\(/g) ?? []).length,
            1,
            'the form asks once, after its Save is kept',
        );
        assertSame(
            /await addingAndChangingWaits\(/.test(appFiles()['app/item-edit.tsx']),
            false,
            'and its Save does not wait on the answer',
        );
    });
}
