// Moving one entry of a list to another place, written once for every list.

import { movedWithin } from '../../modules/list-move.ts';
import { moveHomeBadge, HOME_BADGES } from '../../modules/home-badges.ts';
import { assertSame, test } from './runner.ts';

const ROWS = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];

export function runListMoveTests(): void {
    test('The named row moves to the dropped place, forward or back', () => {
        assertSame(
            [
                movedWithin(ROWS, 'a', 2)?.map((one) => one.id),
                movedWithin(ROWS, 'd', 0)?.map((one) => one.id),
            ],
            [['b', 'c', 'a', 'd'], ['d', 'a', 'b', 'c']],
            'a forward move and a back move both land where dropped',
        );
    });

    test('A move that lands nowhere is nothing: unknown row, outside the list, or its own place', () => {
        assertSame(
            [
                movedWithin(ROWS, 'x', 1),
                movedWithin(ROWS, 'b', -1),
                movedWithin(ROWS, 'b', 4),
                movedWithin(ROWS, 'b', 1),
                movedWithin([], 'a', 0),
            ],
            [null, null, null, null, null],
            'nothing to do answers nothing, and the list is not touched',
        );
    });

    test('A Home badge dropped too far lands on the last place, and a lost drop changes nothing', () => {
        const badges = HOME_BADGES.slice(0, 3);
        assertSame(
            [
                moveHomeBadge(badges, badges[0].id, 99).map((one) => one.id),
                moveHomeBadge(badges, 'not-a-badge', 1).map((one) => one.id),
            ],
            [
                [badges[1].id, badges[2].id, badges[0].id],
                badges.map((one) => one.id),
            ],
            'too far is the end of the row; an unknown badge moves nothing',
        );
    });
}
