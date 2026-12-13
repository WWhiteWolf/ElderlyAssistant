// One piece of work at a time, in the order asked for.

/** Waits for its turn, does the work, and hands back what the work gave. */
export type TakeTurn = <R>(work: () => Promise<R>) => Promise<R>;

/** One line to wait in. Work that fails tells the one who asked, and the next still gets its turn. */
export function createTurns(): TakeTurn {
    let last: Promise<void> = Promise.resolve();
    return (work) => {
        const run = last.then(work);
        last = run.then(
            () => undefined,
            () => undefined,
        );
        return run;
    };
}
