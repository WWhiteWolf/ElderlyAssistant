/// <reference types="node" />
// The line above gives the TypeScript check Node's own descriptions of the
// file tools this guard uses. TypeScript 6 loads none unless asked.
//
// The guard for Options made plug-in: the option folders and the two lists
// must all agree. Every folder has both its files, every option on one list
// is on the other, and every option on the lists has its folder.
//
// The pages list cannot be opened here, because the Mac tests cannot open a
// page, so both lists are read as plain text. The check works on a picture
// of the folder, so it is also run against made-up pictures, to show it
// fails where it should.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_OPTIONS, OPTIONS_OWN_TEXT_FIELDS } from '../../modules/options/all-options.ts';
import type { AnyOptionMeaning } from '../../modules/options/option-shape.ts';
import { assert, assertSame, test } from './runner.ts';

const OPTIONS_FOLDER = fileURLToPath(new URL('../../modules/options/', import.meta.url));

/** What the guard looks at: each folder's files, and the two lists' text. */
type FolderPicture = {
    folders: Record<string, string[]>;
    meaningsList: string;
    pagesList: string;
};

function pictureOf(folder: string): FolderPicture {
    const folders: Record<string, string[]> = {};
    for (const name of readdirSync(folder)) {
        if (statSync(join(folder, name)).isDirectory()) folders[name] = readdirSync(join(folder, name));
    }
    return {
        folders,
        meaningsList: readFileSync(join(folder, 'all-options.ts'), 'utf8'),
        pagesList: readFileSync(join(folder, 'all-option-pages.ts'), 'utf8'),
    };
}

/**
 * The folders a list brings in, from its import lines:
 * `import { whenMissedOption } from './when-missed/meaning.ts'` brings in the
 * folder when-missed.
 *
 * That each one brought in is also on its list is checked elsewhere: the
 * meanings list by counting it once opened, below, and the pages list by
 * the TypeScript check, which refuses it unless every option has its page.
 */
function broughtIn(text: string, file: 'meaning' | 'page'): string[] {
    const pattern = file === 'meaning'
        ? /import \{ \w+ \} from '\.\/([^/']+)\/meaning(?:\.ts)?';/g
        : /import \w+ from '\.\/([^/']+)\/page(?:\.tsx)?';/g;
    return [...text.matchAll(pattern)].map((match) => match[1]);
}

/** Everything wrong with the picture; nothing when it all agrees. */
function optionFolderProblems(picture: FolderPicture): string[] {
    const problems: string[] = [];
    const folders = Object.keys(picture.folders).sort();
    for (const name of folders) {
        const files = picture.folders[name];
        if (!files.includes('meaning.ts')) problems.push(`${name} has no meaning.ts`);
        if (!files.includes('page.tsx')) problems.push(`${name} has no page.tsx`);
    }
    const lists = [
        { which: 'meanings', named: broughtIn(picture.meaningsList, 'meaning') },
        { which: 'pages', named: broughtIn(picture.pagesList, 'page') },
    ];
    for (const list of lists) {
        for (const name of folders) {
            if (!list.named.includes(name)) problems.push(`${name} is not on the ${list.which} list`);
        }
        for (const name of list.named) {
            if (!folders.includes(name)) problems.push(`the ${list.which} list names ${name}, which has no folder`);
        }
    }
    return problems;
}

/** A made-up picture that agrees, for the checks that it fails where it should. */
function goodPicture(): FolderPicture {
    return {
        folders: {
            'when-missed': ['meaning.ts', 'page.tsx'],
            'flexible': ['meaning.ts', 'page.tsx'],
        },
        meaningsList: [
            "import { whenMissedOption } from './when-missed/meaning.ts';",
            "import { flexibleOption } from './flexible/meaning.ts';",
            'export const ALL_OPTIONS = [whenMissedOption, flexibleOption] as const;',
        ].join('\n'),
        pagesList: [
            "import WhenMissedPage from './when-missed/page';",
            "import FlexiblePage from './flexible/page';",
            'const ALL_OPTION_PAGES = { whenMissed: WhenMissedPage, flexible: FlexiblePage };',
        ].join('\n'),
    };
}

export function runOptionFolderTests(): void {
    test('The option folders and both lists agree', () => {
        assertSame(optionFolderProblems(pictureOf(OPTIONS_FOLDER)), [], 'nothing wrong');
        assert(existsSync(join(OPTIONS_FOLDER, 'option-shape.ts')), 'the shape is there');
    });

    test('The meanings list holds each option once, and only what it brings in', () => {
        const meaningsList = readFileSync(join(OPTIONS_FOLDER, 'all-options.ts'), 'utf8');
        const ids = ALL_OPTIONS.map((one) => one.id);
        assertSame(ALL_OPTIONS.length, broughtIn(meaningsList, 'meaning').length, 'one entry per folder brought in');
        assertSame(new Set(ids).size, ids.length, 'no name twice');
    });

    test('An option that shuts others out names listed options that shut it out in return', () => {
        const problems: string[] = [];
        // TypeScript already refuses "shuts out" without "complete"; it
        // cannot see whether the two options name each other.
        const shutsOutOf = (id: string): readonly string[] =>
            ALL_OPTIONS.find((each) => each.id === id)?.completion?.shutsOut ?? [];
        for (const one of ALL_OPTIONS) {
            for (const otherId of shutsOutOf(one.id)) {
                if (!ALL_OPTIONS.some((each) => each.id === otherId)) {
                    problems.push(`${one.id} shuts out ${otherId}, which is not listed`);
                } else if (!shutsOutOf(otherId).includes(one.id)) {
                    problems.push(`${otherId} does not shut out ${one.id} in return`);
                }
            }
        }
        assertSame(problems, [], 'nothing wrong');
    });

    test('The text an option calls the app\'s own is among its own saved fields', () => {
        const options: readonly AnyOptionMeaning[] = ALL_OPTIONS;
        for (const one of options) {
            const own = one.appsOwnText ?? [];
            assertSame(own.filter((field) => !one.savedFields.includes(field)), [], `${one.id} names only its own`);
        }
        assertSame(
            [...OPTIONS_OWN_TEXT_FIELDS].sort(),
            ['holidayIds', 'holidayMove', 'holidayState', 'whenMissed'],
            'the list gathers what each option says, and the name of a day of the person\'s own is not among them',
        );
    });

    test('The guard passes a made-up picture that agrees', () => {
        assertSame(optionFolderProblems(goodPicture()), [], 'nothing wrong');
    });

    test('The guard fails on a folder missing a half', () => {
        const picture = goodPicture();
        picture.folders.flexible = ['meaning.ts'];
        assertSame(optionFolderProblems(picture), ['flexible has no page.tsx'], 'the page is missing');
        picture.folders.flexible = ['page.tsx'];
        assertSame(optionFolderProblems(picture), ['flexible has no meaning.ts'], 'the meaning is missing');
    });

    test('The guard fails on an option missing from either list', () => {
        const noMeaning = goodPicture();
        noMeaning.meaningsList = noMeaning.meaningsList
            .replace("import { flexibleOption } from './flexible/meaning.ts';\n", '')
            .replace(', flexibleOption', '');
        assertSame(optionFolderProblems(noMeaning), ['flexible is not on the meanings list'], 'off the meanings list');

        const noPage = goodPicture();
        noPage.pagesList = noPage.pagesList
            .replace("import FlexiblePage from './flexible/page';\n", '')
            .replace(', flexible: FlexiblePage', '');
        assertSame(optionFolderProblems(noPage), ['flexible is not on the pages list'], 'off the pages list');
    });

    test('The guard fails on a list naming an option with no folder', () => {
        const picture = goodPicture();
        delete picture.folders.flexible;
        assertSame(
            optionFolderProblems(picture),
            [
                'the meanings list names flexible, which has no folder',
                'the pages list names flexible, which has no folder',
            ],
            'no folder',
        );
    });
}
