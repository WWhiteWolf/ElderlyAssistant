// Which page a kind has, and a reminder's own page with its row outlined.
//
// Plain, with no React Native, so the
// Mac tests load it.

import type { Href } from 'expo-router';
import { reminderSourceOf } from '../scheduler/translators/translate.ts';
import type { ReminderKind } from './reminder-types.ts';

/** A kind's page: the kind's own name. The page check holds that each kind has one. */
function pageNameOf(kind: ReminderKind): `/${ReminderKind}` {
    return `/${kind}`;
}

/** The page of a kind. */
export function pageOfKind(kind: ReminderKind): Href {
    return pageNameOf(kind);
}

/** The page of the reminder's kind, with its row outlined. */
export function ownPageOf(kind: ReminderKind, id: string): Href {
    return { pathname: pageNameOf(kind), params: { highlight: id } };
}

/**
 * The page a tap on an alert's own words opens, from what the alert carries,
 * or nothing when it is not a reminder's. The saved list is not asked, so the
 * page opens when the list cannot be read, and the page says so.
 */
export function pageOfAlert(carried: Record<string, unknown> | undefined): Href | null {
    const { source, itemId } = carried ?? {};
    if (typeof source !== 'string' || typeof itemId !== 'string') return null;
    const what = reminderSourceOf(source);
    return what === undefined ? null : ownPageOf(what.kind, itemId);
}
