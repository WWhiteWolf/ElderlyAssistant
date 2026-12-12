// Whether the last run worked, and what to say when it did not.
//
// Until this file existed the module could fail completely and the app looked
// exactly as it does when everything is well: every error was caught and turned
// into silence, so there was nothing to look at afterwards and no way to tell a
// real fault from a mis-set time.
//
// Nothing here touches storage, the phone, React Native or Expo. It is plain
// data and plain arithmetic, so Node can run every case of it on a Mac with no
// build and no simulator — the same shape as the six readers and the reconcile.
// The scheduler writes the record; the housing reads it and speaks.

import { dayKeyOf, noonOfDayKey, startOfDayAhead, weekdayDateText } from '../constants/dates.ts';

/** Where the record of the last several runs is kept. */
export const HEALTH_KEY = 'reminder_health';

/** Where the note of what has already been said today is kept. */
export const NOTICE_SEEN_KEY = 'reminder_notice_seen';

/** Where the reminders that never reached Patrick are kept until he is told. */
export const MISSES_KEY = 'reminder_misses';

/**
 * How many runs are kept.
 *
 * More than one, because the module runs on launch, on every return to the
 * front and after every save — so a failure at breakfast would otherwise be
 * wiped out by a good run at noon, and there would be nothing left to chase.
 */
export const RUNS_KEPT = 10;

/**
 * One thing that went wrong in a run.
 *
 * Whether each kind speaks, where it comes in the pop-up, and what it says
 * are in `FAULTS` below, one row per kind.
 */
export type RunFault =
    // The phone is not letting the app show reminders at all. Nothing was
    // armed, and nothing will arrive until it is turned back on.
    | { kind: 'permission' }
    // Some reminders could not be put onto the phone. They do not exist.
    | { kind: 'create'; count: number }
    // Some reminders the saved state no longer wants could not be taken off.
    | { kind: 'cancel'; count: number }
    // The saved reminder list could not be read. The reminders it set are
    // left on the phone, the fault is reported, and the next run tries again.
    | { kind: 'list' }
    // The run stopped part-way on something unexpected.
    | { kind: 'stopped' }
    // The day did not roll over, so yesterday's missed reminders may not be
    // listed.
    | { kind: 'reset' }
    // Yesterday's delivered banners could not be taken down.
    | { kind: 'sweep' };

/** What one run did, and how it went. */
export interface RunRecord {
    /** When the run happened. */
    at: number;
    /** Everything that went wrong in it. Empty means it went well. */
    faults: RunFault[];
    /** How many reminders it put onto the phone. */
    created: number;
    /** How many it took off. */
    cancelled: number;
    /** How many were already right and were left alone. */
    kept: number;
}

/**
 * One reminder that never reached Patrick.
 *
 * This is the safety net under single moments. A repeating alarm fires whether
 * or not the app is ever opened; a single moment does not, because only the
 * next occurrence is ever on the phone. So a stretch away costs every
 * occurrence after the first, and his ruling is that the move is fine as long
 * as a missed firing is noted on opening.
 */
export interface Miss {
    itemId: string;
    /** The item's own name, as the page shows it. */
    label: string;
    /** The most recent day it was missed, in the fixed form 2026-12-10. */
    forDay: string;
}

/** What has already been said, and on which day. */
export interface NoticeSeen {
    /** The day it was said on, in the fixed form 2026-12-10. */
    day: string;
    /** Which faults were tapped away that day. */
    dismissed: string[];
}

/** What the pop-up should show. */
export interface Notice {
    title: string;
    /** One line per fault and then one per miss, in the order below. */
    lines: string[];
    /** The last line, under the rest. */
    footer: string;
    /** The faults being shown, so tapping the pop-up away can name them. */
    signatures: string[];
    /** The items whose misses are shown, cleared for good on that same tap. */
    missIds: string[];
}

export const NOTICE_TITLE = 'Some reminders did not reach you';
export const NOTICE_ATTENTION_TITLE = 'Some reminders need attention';

export const NOTICE_FOOTER =
    'Settings › Scheduled Reminders shows what your phone is holding.';

type FaultKind = RunFault['kind'];
type FaultOf<K extends FaultKind> = Extract<RunFault, { kind: K }>;

/** How a fault that speaks is put in front of Patrick. */
interface SpokenFault<F extends RunFault> {
    /** The sentence it puts on screen. */
    sentence: (fault: F) => string;
    /** It turns the title to `NOTICE_ATTENTION_TITLE`. */
    needsAttention: boolean;
}

/**
 * Every kind of fault, one row each, in the order the pop-up says them.
 *
 * A fault speaks when a reminder he expects will not arrive, or when one he
 * stopped may still arrive. A fault that only touches what is on screen is
 * quiet: it is written down and never said. TypeScript refuses a kind of
 * fault with no row.
 *
 * Permission comes first, because it stops everything and it is the one
 * Patrick can put right himself in a few taps. Then the reminders that are
 * missing, then the run that did not finish.
 */
const FAULTS: { [K in FaultKind]: SpokenFault<FaultOf<K>> | 'quiet' } = {
    permission: {
        sentence: () => 'Your phone is not letting this app show reminders, so none of them '
            + "will arrive. You can turn it back on in the phone's own Settings, "
            + 'under Notifications.',
        needsAttention: false,
    },
    create: {
        sentence: (fault) => fault.count === 1
            ? '1 reminder could not be set on your phone. It is not there and will '
                + 'not arrive.'
            : `${fault.count} reminders could not be set on your phone. They are not `
                + 'there and will not arrive.',
        needsAttention: false,
    },
    // A reminder that should have stopped may still arrive, so this is as loud
    // as a failed create, and the only one that needs his attention.
    cancel: {
        sentence: (fault) => fault.count === 1
            ? '1 reminder that should have stopped could not be taken off your phone. '
                + 'It may still arrive.'
            : `${fault.count} reminders that should have stopped could not be taken `
                + 'off your phone. They may still arrive.',
        needsAttention: true,
    },
    list: {
        sentence: () => 'The app could not read your reminders list, so the '
            + 'reminders already on the phone were left as they are. It will try again '
            + 'next time.',
        needsAttention: false,
    },
    // Speaks because a failed rollover can leave a missed reminder untold.
    reset: {
        sentence: () => 'The app could not finish starting the day, so yesterday\'s missed '
            + 'reminders may not be listed. It will try again the next time it opens.',
        needsAttention: false,
    },
    stopped: {
        sentence: () => 'The app could not finish setting up your reminders. Some of them may '
            + 'not arrive.',
        needsAttention: false,
    },
    // Only leaves old banners on screen.
    sweep: 'quiet',
};

/** The pop-up's order, read from the rows. */
const SPEAKING_ORDER = Object.keys(FAULTS) as FaultKind[];

/** A fault's row, or nothing when the fault is quiet. */
function spokenRowOf(fault: RunFault): SpokenFault<RunFault> | null {
    // The row for a kind takes a fault of that kind, which this one is.
    const row = FAULTS[fault.kind] as SpokenFault<RunFault> | 'quiet';
    return row === 'quiet' ? null : row;
}

/**
 * What names one fault, for the purpose of not saying it twice in a day.
 *
 * The count is deliberately left out of create and cancel signatures: two
 * reminders failing this morning and three failing this afternoon are the same
 * trouble, and a pop-up that came back for the second would be the kind you
 * learn to tap away without reading.
 */
export function faultSignature(fault: RunFault): string {
    return fault.kind;
}

/**
 * The sentence one miss puts on screen.
 *
 * Patrick's own wording, carried across whole from Still To Do. The day is
 * "yesterday" only when it was yesterday, and otherwise the day as the pages
 * write it, "Mon Dec 9" (Patrick). A day that cannot be read is left out:
 * "Take pills is hanging!" (Patrick). `today` is today in the fixed form.
 */
export function missSentence(miss: Miss, today: string): string {
    const when = missedDayWords(miss.forDay, today);
    return when === null ? `${miss.label} is hanging!` : `${miss.label} from ${when} is hanging!`;
}

/** "yesterday", the day itself, or nothing when the day cannot be read. */
function missedDayWords(forDay: string, today: string): string | null {
    const day = noonOfDayKey(forDay);
    const now = noonOfDayKey(today);
    if (day === null || now === null) return null;
    if (forDay === dayKeyOf(new Date(startOfDayAhead(now, -1)))) return 'yesterday';
    return weekdayDateText(new Date(day), new Date(now));
}

/** One item the tree called missed, with the days it was missed. */
export interface MissableItem {
    id: string;
    label: string;
    /** The missed days, each a moment on that day, oldest first. */
    missedDays: number[];
}

/**
 * What the notice says was missed, worked out as the day rolls over.
 *
 * The tree has already decided which items were missed, from each one's saved
 * Done time (piece 5a). Nothing here decides again: no tick, and no rule for a
 * stretch away. An item with no missed day is not a miss.
 *
 * One miss per item is the rule, dated the most recent day it was missed, so
 * a Weekly missed on Monday and told on Friday says Monday (Patrick).
 */
export function missesForRollover(items: MissableItem[]): Miss[] {
    const misses: Miss[] = [];
    for (const item of items) {
        if (item.missedDays.length === 0) continue;
        const latest = Math.max(...item.missedDays);
        misses.push({ itemId: item.id, label: item.label, forDay: dayKeyOf(new Date(latest)) });
    }
    return misses;
}

/**
 * Fold fresh misses into the ones already waiting to be told.
 *
 * One miss per item, the most recent (Patrick), so a fortnight away gives one
 * line per item rather than fourteen.
 */
export function mergeMisses(existing: Miss[], fresh: Miss[]): Miss[] {
    const merged = existing.filter(
        (old) => !fresh.some((one) => one.itemId === old.itemId),
    );
    return [...merged, ...fresh];
}

/** Add a run to the record, keeping only the last several. */
export function addRun(records: RunRecord[], record: RunRecord): RunRecord[] {
    return [record, ...records].slice(0, RUNS_KEPT);
}

/**
 * What the pop-up should say, or nothing at all.
 *
 * It carries two kinds of thing, and one pop-up carries both because two
 * pop-ups stacking on opening is what teaches a person to tap without reading.
 * The faults come first — those are the app's own failures — and then the
 * misses, which are reminders that did not reach him for any other reason.
 *
 * Only the newest run is looked at for faults, because the pop-up describes how
 * things stand now: a fault cured since should not still be nagging. The older
 * runs are kept for chasing something, not for speaking.
 *
 * The two are silenced differently, and that is deliberate. A fault tapped away
 * is silent until the next day and comes back if it is still there, because it
 * is a state. A miss tapped away is gone for good, because it is an event and
 * he has now been told of it — and it is always shown before he has any chance
 * to deal with the item, since the app cannot be used without being opened.
 */
export function noticeFor(
    latest: RunRecord | null,
    seen: NoticeSeen | null,
    today: string,
    misses: Miss[] = [],
): Notice | null {
    const alreadySaid = seen && seen.day === today ? seen.dismissed : [];
    const toSay: { fault: RunFault; row: SpokenFault<RunFault> }[] = [];
    for (const fault of latest ? latest.faults : []) {
        const row = spokenRowOf(fault);
        if (row && !alreadySaid.includes(faultSignature(fault))) toSay.push({ fault, row });
    }

    if (toSay.length === 0 && misses.length === 0) return null;

    toSay.sort((a, b) => SPEAKING_ORDER.indexOf(a.fault.kind) - SPEAKING_ORDER.indexOf(b.fault.kind));

    return {
        title: toSay.some(({ row }) => row.needsAttention)
            ? NOTICE_ATTENTION_TITLE
            : NOTICE_TITLE,
        lines: [
            ...toSay.map(({ fault, row }) => row.sentence(fault)),
            ...misses.map((miss) => missSentence(miss, today)),
        ],
        footer: NOTICE_FOOTER,
        signatures: toSay.map(({ fault }) => faultSignature(fault)),
        missIds: misses.map((miss) => miss.itemId),
    };
}

/**
 * The note to write down when the pop-up is tapped away.
 *
 * What was already tapped away today is kept, so dismissing a new fault this
 * afternoon does not un-silence one dismissed this morning. A note from
 * yesterday is dropped rather than added to.
 */
export function markSeen(
    seen: NoticeSeen | null,
    signatures: string[],
    today: string,
): NoticeSeen {
    const carried = seen && seen.day === today ? seen.dismissed : [];
    const dismissed = [...carried];
    for (const signature of signatures) {
        if (!dismissed.includes(signature)) dismissed.push(signature);
    }
    return { day: today, dismissed };
}
