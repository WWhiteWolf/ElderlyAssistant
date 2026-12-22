// Home badges: which pages sit on Home, the remembered order, and a step
// across the grid. Options is not on this grid. The gear is not a badge.

import { PAGE_LABELS } from '../constants/page-names.ts';
import { SAVED } from '../constants/saved-names.ts';
import { movedWithin } from './list-move.ts';
import { savedOrSaid } from './not-saved.ts';
import type { ReadingStorage, SavingStorage } from './phone-storage.ts';

/**
 * The badges as written, each id kept as its own word. A badge's id is its
 * page's name, so the page check holds that every badge has a page.
 */
function badgesOf<Id extends string>(list: { id: Id; label: string; icon: string }[]) {
    return list;
}

export const HOME_BADGES = badgesOf([
    { id: 'appointments', label: PAGE_LABELS.appointments, icon: '✅' },
    { id: 'birthdays', label: PAGE_LABELS.birthdays, icon: '🎂' },
    { id: 'bucketlist', label: PAGE_LABELS.bucketlist, icon: '😊' },
    { id: 'yearly', label: PAGE_LABELS.yearly, icon: '🔭' },
    { id: 'quarterly', label: PAGE_LABELS.quarterly, icon: '🍁' },
    { id: 'monthly', label: PAGE_LABELS.monthly, icon: '🌓' },
    { id: 'weekly', label: PAGE_LABELS.weekly, icon: '🗓️' },
    { id: 'calendar', label: PAGE_LABELS.calendar, icon: '📅' },
    { id: 'daily', label: PAGE_LABELS.daily, icon: '☀️' },
    { id: 'helper', label: PAGE_LABELS.helper, icon: '🤔' },
]);

export type HomeBadge = (typeof HOME_BADGES)[number];

/**
 * A badge's earlier name, still in arrangements and backups saved before the
 * page took its own word: Helper was `where`. The one reading below lands it.
 */
const RENAMED_BADGES: Record<string, HomeBadge['id']> = { where: 'helper' };

export function parseSavedHomeOrder(raw: string | null): string[] | null {
    if (raw == null || raw === '') return null;
    try {
        const value = JSON.parse(raw) as unknown;
        if (!Array.isArray(value) || value.some((one) => typeof one !== 'string')) {
            return null;
        }
        return value as string[];
    } catch {
        return null;
    }
}

export function applySavedHomeOrder(saved: string[] | null): HomeBadge[] {
    const byId = new Map<string, HomeBadge>(HOME_BADGES.map((one) => [one.id, one]));
    const seen = new Set<string>();
    const out: HomeBadge[] = [];
    if (saved) {
        for (const savedId of saved) {
            const id = RENAMED_BADGES[savedId] ?? savedId;
            const one = byId.get(id);
            if (!one || seen.has(id)) continue;
            out.push(one);
            seen.add(id);
        }
    }
    for (const one of HOME_BADGES) {
        if (!seen.has(one.id)) out.push(one);
    }
    return out;
}

/** The saved arrangement is the badge ids, in the order Home shows. */
export function homeOrderText(list: HomeBadge[]): string {
    return JSON.stringify(list.map((one) => one.id));
}

export async function readHomeArrangement(storage: ReadingStorage): Promise<HomeBadge[]> {
    const raw = await storage.getItem(SAVED.homeOrder.name);
    return applySavedHomeOrder(parseSavedHomeOrder(raw));
}

/** Save the arrangement. The answer is whether it was saved. */
export function writeHomeArrangement(storage: SavingStorage, list: HomeBadge[]): Promise<boolean> {
    return savedOrSaid(() => storage.setItem(SAVED.homeOrder.name, homeOrderText(list)), SAVED.homeOrder.name);
}

/**
 * A backup carries the saved id list. A missing or unreadable value is
 * not an arrangement, so Replace leaves the phone's order alone.
 */
export function homeArrangementFromBackup(raw: string | null | undefined): HomeBadge[] | null {
    if (typeof raw !== 'string' || raw === '') return null;
    const parsed = parseSavedHomeOrder(raw);
    if (parsed == null) return null;
    return applySavedHomeOrder(parsed);
}

/** A too-far drop lands on the last place: Home's own policy, before the one move. */
export function moveHomeBadge(list: HomeBadge[], id: string, toIndex: number): HomeBadge[] {
    const to = Math.max(0, Math.min(list.length - 1, toIndex));
    return movedWithin(list, id, to) ?? list;
}

/**
 * From one place on the Home grid to another, in badges across and rows
 * down, on a grid of `columns`. A badge standing aside while another is held
 * slides by this many of its own widths and heights.
 */
export function gridStep(from: number, to: number, columns: number): { across: number; down: number } {
    return {
        across: (to % columns) - (from % columns),
        down: Math.floor(to / columns) - Math.floor(from / columns),
    };
}
