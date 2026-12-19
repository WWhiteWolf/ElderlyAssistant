// What a page is handed: expo-router can give a param as one value or
// several, and every page reads it the same way here.
//
// Plain, with no React Native, so the Mac tests load it.

import { isCurrentSavedKind } from '../scheduler/translators/translate.ts';
import type { ReminderKind } from './reminder-types.ts';

/** The param's value: the first one, when there are several. */
export function asParam(value: string | string[] | undefined): string | undefined {
    if (Array.isArray(value)) return value[0];
    return value;
}

/** The reminder kind a page is handed, or Daily when it is not one. */
export function kindParamOf(value: string | string[] | undefined): ReminderKind {
    const kind = asParam(value);
    return isCurrentSavedKind(kind) ? kind : 'daily';
}
