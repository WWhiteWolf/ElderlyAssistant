// The page check on the Mac reads a list of the app's pages that Expo makes,
// `.expo/types/router.d.ts`. Expo makes it from the files in `app/`, and only
// when it is asked to, so the list can fall behind the pages. A list that is
// behind checks every page name against the wrong pages. This holds the list
// to the pages.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assert, assertSame, test } from './runner.ts';

const PROJECT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PAGES = join(PROJECT, 'app');
const PAGE_LIST = join(PROJECT, '.expo', 'types', 'router.d.ts');
const HOW_IT_IS_MADE = 'Make it from the project folder: npx expo customize tsconfig.json';

/** Expo's own page: on its list, with no file in `app/`. */
const EXPO_OWN_PAGE = '/_sitemap';

/** The name of each page the app has: its file's place in `app/`, an `index` being its folder. */
function pagesOfTheApp(): string[] {
    const names: string[] = [];
    for (const entry of readdirSync(PAGES, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile()) continue;
        const place = relative(PAGES, join(entry.parentPath, entry.name)).split(sep).join('/');
        const page = /^(.*)\.[jt]sx?$/.exec(place)?.[1];
        // A layout frames pages, and a file named with a + serves the router; neither is a page.
        if (page === undefined || /(^|\/)(_layout|\+[^/]*)$/.test(page)) continue;
        names.push(`/${page}`.replace(/\/index$/, '') || '/');
    }
    return names.sort();
}

/** The name of each page on Expo's list, its own left out. */
function pagesOnTheList(): string[] {
    const names = new Set<string>();
    for (const found of readFileSync(PAGE_LIST, 'utf8').matchAll(/pathname: `([^`]*)`/g)) {
        names.add(found[1]);
    }
    names.delete(EXPO_OWN_PAGE);
    return [...names].sort();
}

export function runPageListTests(): void {
    test('The list the page check reads holds the app’s pages, no more and no fewer', () => {
        assert(existsSync(PAGE_LIST), `The page list has not been made. ${HOW_IT_IS_MADE}`);
        assertSame(pagesOnTheList(), pagesOfTheApp(), `The page list is behind the pages in app/. ${HOW_IT_IS_MADE}`);
    });
}
