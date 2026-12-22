// Where a held entry lands, and how its neighbours make room, on a reminder
// list and on the Home grid.
//
// A row's place is where it sits in the list. That does not change when
// the list scrolls. The finger's place on the screen is shifted by how
// far the list has scrolled, so the two can be compared.

export function placeInList(fingerY: number, listTop: number, scrolled: number): number {
    return fingerY - listTop + scrolled;
}

/** The row whose middle is nearest the place: a list is a grid one cell wide. */
export function rowUnderPlace(place: number, rows: { y: number; h: number }[]): number {
    return cellUnderPlace(0, place, rows.map(({ y, h }) => ({ x: 0, y, w: 0, h })));
}

/** The cell whose middle is nearest the finger, among cells measured on the screen. */
export function cellUnderPlace(
    fingerX: number,
    fingerY: number,
    cells: { x: number; y: number; w: number; h: number }[],
): number {
    let best = 0;
    let bestDistance = Infinity;
    cells.forEach((cell, index) => {
        const distance = (cell.x + cell.w / 2 - fingerX) ** 2 + (cell.y + cell.h / 2 - fingerY) ** 2;
        if (distance < bestDistance) {
            bestDistance = distance;
            best = index;
        }
    });
    return best;
}

/**
 * The place a neighbour stands in while the held entry, from `from`, hovers
 * over `to`: each entry between the two steps one place toward where the held
 * one came from, and every other entry stays where it is. The one rule for
 * a row standing aside on a list and a badge standing aside on Home. The
 * list itself is not reordered until the held entry is let go.
 */
export function neighborPlace(index: number, from: number, to: number): number {
    if (from < to && index > from && index <= to) return index - 1;
    if (from > to && index >= to && index < from) return index + 1;
    return index;
}
