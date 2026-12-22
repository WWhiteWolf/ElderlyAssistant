// A held row on a long list lands on the row under the finger after a scroll,
// a held badge on the cell under the finger, and the neighbours make room.

import { cellUnderPlace, neighborPlace, placeInList, rowUnderPlace } from '../../modules/list-place.ts';
import { assertSame, test } from './runner.ts';

function rowsOf(count: number, height: number): { y: number; h: number }[] {
    return Array.from({ length: count }, (_, index) => ({ y: index * height, h: height }));
}

export function runListPlaceTests(): void {
    test('A short move at the top of an unscrolled list stays nearby', () => {
        const height = 80;
        const rows = rowsOf(16, height);
        const listTop = 100;
        const finger = listTop + height + height / 2;
        const place = placeInList(finger, listTop, 0);
        assertSame(rowUnderPlace(place, rows), 1, 'one row down lands one row down');
    });

    test('A short move on a scrolled list stays a short distance away', () => {
        const height = 80;
        const rows = rowsOf(30, height);
        const listTop = 100;
        const scrolled = 22 * height;
        const from = 28;
        const finger = listTop + (from * height - scrolled) + height / 2 - height;
        const place = placeInList(finger, listTop, scrolled);
        assertSame(rowUnderPlace(place, rows), from - 1, 'one row up near the bottom stays one row up');
    });

    test('A finger on a bottom row of a scrolled list does not land at the top', () => {
        const height = 80;
        const rows = rowsOf(30, height);
        const listTop = 100;
        const scrolled = 22 * height;
        const row = 24;
        const finger = listTop + (row * height - scrolled) + height / 2;
        const place = placeInList(finger, listTop, scrolled);
        assertSame(rowUnderPlace(place, rows), row, 'the row under the finger is the one that is kept');
    });

    test('Held forward, the entries it passes each step one place back', () => {
        const places = [0, 1, 2, 3, 4, 5].map((index) => neighborPlace(index, 1, 4));
        assertSame(places.join(','), '0,1,1,2,3,5', 'two, three and four step back; the rest stay');
    });

    test('Held backward, the entries it passes each step one place on', () => {
        const places = [0, 1, 2, 3, 4, 5].map((index) => neighborPlace(index, 4, 1));
        assertSame(places.join(','), '0,2,3,4,4,5', 'one, two and three step on; the rest stay');
    });

    test('Held over its own place, every entry stays', () => {
        const places = [0, 1, 2, 3].map((index) => neighborPlace(index, 2, 2));
        assertSame(places.join(','), '0,1,2,3', 'nothing moves');
    });

    test('The cell under the finger is the one whose middle is nearest, on a two-column grid', () => {
        const cells = [0, 1, 2, 3, 4, 5].map((index) => ({
            x: 20 + (index % 2) * 180,
            y: 100 + Math.floor(index / 2) * 120,
            w: 180,
            h: 120,
        }));
        assertSame(cellUnderPlace(20 + 180 + 90, 100 + 120 + 60, cells), 3, 'the right cell of the second row');
        assertSame(cellUnderPlace(25, 105, cells), 0, 'a corner of the first cell is still the first cell');
        assertSame(cellUnderPlace(20 + 90, 100 + 2 * 120 + 119, cells), 4, 'the bottom edge of the left cell of the third row');
    });
}
