/// <reference types="node" />
// The line above gives the TypeScript check Node's own descriptions of the
// file tools this test uses. TypeScript 6 loads none unless asked.
//
// The User's Guide. Its words are kept twice: in the Guide document,
// `docs/user-guide.md`, and in the app, `constants/user-guide.ts`.
// The first test holds the two together, piece by piece and in order, so a
// change made to one and not the other is seen at the next run. The others
// hold the sections another page opens the Guide at: each one named has its
// heading in the Guide, once, so a link can never open on nothing.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GUIDE_SECTIONS, USER_GUIDE_BLOCKS } from '../../constants/user-guide.ts';
import { assertSame, test } from './runner.ts';

const GUIDE_DOCUMENT = fileURLToPath(new URL('../../docs/user-guide.md', import.meta.url));

/** The rule that sets the Guide's own words apart in the document: the note above it, and the Helper pop-ups below. */
const RULE = '---';

/** One piece of the Guide, as either copy holds it: a heading, a paragraph, or a bullet at its depth. */
type GuidePiece = string;

/** The app's copy, piece by piece. A block of plain lines is a paragraph each, as the document writes them. */
function piecesInApp(): GuidePiece[] {
    return USER_GUIDE_BLOCKS.flatMap((block) => {
        if (block.type === 'heading') return [`heading: ${block.text}`];
        if (block.type === 'paragraph') return [`paragraph: ${block.text}`];
        if (block.type === 'lines') return block.items.map((line) => `paragraph: ${line}`);
        return block.items.map((bullet) => `bullet ${bullet.level ?? 0}: ${bullet.text}`);
    });
}

/**
 * The document's copy, piece by piece: what lies between its two rules. A
 * heading is a line that begins `## `; a bullet begins `- `, two spaces in
 * for each step of depth; a paragraph or a bullet written over several lines
 * is one piece, its lines joined by a space; an empty line ends a piece.
 */
function piecesInDocument(text: string): GuidePiece[] {
    const lines = text.split('\n');
    const first = lines.indexOf(RULE);
    const second = lines.indexOf(RULE, first + 1);
    const pieces: GuidePiece[] = [];
    let open = false;
    for (const line of lines.slice(first + 1, second)) {
        const bullet = /^( *)- (.*)$/.exec(line);
        if (line.trim() === '') {
            open = false;
        } else if (line.startsWith('## ')) {
            pieces.push(`heading: ${line.slice(3).trim()}`);
            open = false;
        } else if (bullet !== null) {
            pieces.push(`bullet ${bullet[1].length / 2}: ${bullet[2].trim()}`);
            open = true;
        } else if (open) {
            pieces[pieces.length - 1] += ` ${line.trim()}`;
        } else {
            pieces.push(`paragraph: ${line.trim()}`);
            open = true;
        }
    }
    return pieces;
}

export function runUserGuideTests(): void {
    test('The Guide in the app and the Guide document say the same, piece by piece', () => {
        const inApp = piecesInApp();
        const inDocument = piecesInDocument(readFileSync(GUIDE_DOCUMENT, 'utf8'));
        const firstApart = inApp.findIndex((piece, at) => piece !== inDocument[at]);
        assertSame(
            firstApart < 0 ? [] : [inApp[firstApart], inDocument[firstApart]],
            [],
            'the first piece where the app, then the document, come apart',
        );
        assertSame(inDocument.length, inApp.length, 'neither copy has pieces the other lacks');
    });

    test('Every section a page opens the Guide at is a heading in the Guide, once', () => {
        const headings = USER_GUIDE_BLOCKS.flatMap((block) => (block.type === 'heading' ? [block.text] : []));
        for (const section of Object.values(GUIDE_SECTIONS)) {
            assertSame(headings.filter((heading) => heading === section).length, 1, `the heading "${section}"`);
        }
    });

    test('No two headings of the Guide are the same, so each names one place', () => {
        const headings = USER_GUIDE_BLOCKS.flatMap((block) => (block.type === 'heading' ? [block.text] : []));
        assertSame(headings.length, new Set(headings).size, 'each heading once');
    });
}
