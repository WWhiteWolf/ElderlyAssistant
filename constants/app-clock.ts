// The app's clock: the one place the app asks what time it is.
//
// The real app answers with the phone's clock. The test clock build runs
// ahead of it by an offset Patrick sets in Settings, so a day months away
// can be lived through now. Every `Date.now()` and every empty `new Date()`
// in the app's code asks here instead; `scheduler/tests/appclock.test.ts`
// fails when one is written anywhere else.
//
// Plain, with no React Native, so the Mac tests load it. The offset is
// handed in by `modules/test-clock.ts`, which keeps it on the phone; in the
// real app nothing ever hands one in, and the clock is the phone's.

let offsetMs = 0;

/** The app's time now, in milliseconds since 1970, as `Date.now()` gives it. */
export function appNow(): number {
    return Date.now() + offsetMs;
}

/** How far ahead of the phone's clock the app's clock runs: 0 in the real app. */
export function appClockOffset(): number {
    return offsetMs;
}

/** Run the app's clock `ms` ahead of the phone's; 0 puts it back onto the phone's. */
export function setAppClockOffset(ms: number): void {
    offsetMs = ms;
}
