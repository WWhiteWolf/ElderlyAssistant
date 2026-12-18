// The newest of what a page hands in.
//
// A long-lived gesture or callback, made once, must act on the latest
// callbacks and lists a drawing hands in, without being rebuilt each time.
// Writing a ref during the drawing is the shortcut React's drawing-speed
// tool refuses, and it skips any component that takes it (finding 93). This
// piece writes the ref just after the drawing instead, which React allows,
// and everything that fires later — a tap, a drag, a timer — reads the
// newest value through it.

import { useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * The newest `value` this component has drawn with. The holder is the same
 * object on every drawing, so a gesture or callback made once can keep it;
 * `current` is set just after each drawing, never during one, and before
 * the drawing is shown, so nothing — not even the fastest tap — can fire
 * while the holder still has the drawing before.
 */
export function useNewest<T>(value: T): RefObject<T> {
    const held = useRef(value);
    useLayoutEffect(() => {
        held.current = value;
    });
    return held;
}
