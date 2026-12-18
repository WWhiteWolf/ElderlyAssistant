// Moving one entry of a list to another place, written once.
//
// Dragging a row on a kind's page, on Daily, and a badge on Home are all the
// same move: lift the named entry out of the rows that are showing and set it
// down at the dropped place. Each caller hands in the rows showing on its own
// page; what the pages do with the moved list afterward is theirs.

/**
 * The showing rows with the named one moved to that place, or nothing when
 * the move lands nowhere: the name is not among them, the place is outside
 * them, or it is the row's own place. A caller that pulls a too-far drop
 * back into range, as Home does, does so before asking.
 */
export function movedWithin<T extends { id: string }>(
    showing: T[],
    fromId: string,
    toIndex: number,
): T[] | null {
    const from = showing.findIndex((one) => one.id === fromId);
    if (from < 0 || toIndex < 0 || toIndex >= showing.length || from === toIndex) return null;
    const next = [...showing];
    const [moved] = next.splice(from, 1);
    next.splice(toIndex, 0, moved);
    return next;
}
