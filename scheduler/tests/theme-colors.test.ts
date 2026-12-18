// The themes' colors and the Letters and Page sums in
// constants/theme-colors.ts: the two themes hold the same things, every
// color is a real color, every step shows, each step touches only its own
// colors, and the link follows the card heading.

import {
    applyLookShifts,
    clampLookShift,
    LOOK_STEPS_EACH_WAY,
    Themes,
    withLink,
    type ThemeName,
} from '../../constants/theme-colors.ts';
import { assert, assertSame, test } from './runner.ts';

const THEME_NAMES: ThemeName[] = ['light', 'dark'];

/** The colors Letters moves, as applyLookShifts writes them. */
const LETTERING_COLORS = ['bodyText', 'mutedText', 'tileLabel', 'cardTitle', 'settingValue', 'pill'] as const;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

// How far apart two colors read, worked out here on its own, the WCAG way:
// (lighter + 0.05) / (darker + 0.05), from 1 to 1 up to 21 to 1. Small print
// wants at least 4.5 to 1.
function contrastRatio(hexA: string, hexB: string): number {
    const luminance = (hex: string): number => {
        const n = parseInt(hex.slice(1), 16);
        const channel = (c: number): number => {
            const s = c / 255;
            return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
    };
    const a = luminance(hexA);
    const b = luminance(hexB);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Every step from one end of the range to the other, in order. */
function everyStep(): number[] {
    const steps: number[] = [];
    for (let step = -LOOK_STEPS_EACH_WAY; step <= LOOK_STEPS_EACH_WAY; step++) steps.push(step);
    return steps;
}

export function runThemeColorsTests(): void {
    test('the two themes hold the same things, each of the same kind', () => {
        const light = Themes.light as Record<string, unknown>;
        const dark = Themes.dark as Record<string, unknown>;
        assertSame(Object.keys(light), Object.keys(dark), 'the two themes should hold the same entries in the same order');
        for (const key of Object.keys(light)) {
            assertSame(typeof dark[key], typeof light[key], `${key} should be the same kind of thing in both themes`);
        }
    });

    test('every color in both themes is a real #rrggbb color', () => {
        for (const name of THEME_NAMES) {
            const theme = Themes[name] as Record<string, unknown>;
            for (const [key, value] of Object.entries(theme)) {
                if (typeof value === 'string' && value.startsWith('#')) {
                    assert(HEX_COLOR.test(value), `${name} ${key} should be #rrggbb, got ${String(value)}`);
                }
            }
        }
    });

    test('at Middle the theme is handed back unchanged', () => {
        for (const name of THEME_NAMES) {
            assertSame(applyLookShifts(Themes[name], 0, 0), Themes[name], `${name} at Middle should be the theme itself`);
        }
    });

    test('every Letters step changes every lettering color, on both themes', () => {
        for (const name of THEME_NAMES) {
            let before = applyLookShifts(Themes[name], -LOOK_STEPS_EACH_WAY, 0);
            for (const step of everyStep().slice(1)) {
                const after = applyLookShifts(Themes[name], step, 0);
                for (const color of LETTERING_COLORS) {
                    assert(after[color] !== before[color], `${name} ${color} should change from Letters step ${step - 1} to ${step}`);
                }
                before = after;
            }
        }
    });

    test('every Page step changes the page color, on both themes', () => {
        for (const name of THEME_NAMES) {
            let before = applyLookShifts(Themes[name], 0, -LOOK_STEPS_EACH_WAY);
            for (const step of everyStep().slice(1)) {
                const after = applyLookShifts(Themes[name], 0, step);
                assert(after.pageBackground !== before.pageBackground, `${name} page should change from Page step ${step - 1} to ${step}`);
                before = after;
            }
        }
    });

    test('Letters leaves the page alone, and Page leaves the letters alone', () => {
        for (const name of THEME_NAMES) {
            const letters = applyLookShifts(Themes[name], LOOK_STEPS_EACH_WAY, 0);
            assertSame(letters.pageBackground, Themes[name].pageBackground, `${name} Letters should not touch the page`);
            const page = applyLookShifts(Themes[name], 0, LOOK_STEPS_EACH_WAY);
            for (const color of LETTERING_COLORS) {
                assertSame(page[color], Themes[name][color], `${name} Page should not touch ${color}`);
            }
        }
    });

    test('every shifted color is still a real #rrggbb color', () => {
        for (const name of THEME_NAMES) {
            for (const step of everyStep()) {
                const shifted = applyLookShifts(Themes[name], step, step);
                for (const color of [...LETTERING_COLORS, 'pageBackground'] as const) {
                    assert(HEX_COLOR.test(shifted[color]), `${name} ${color} at step ${step} should be #rrggbb, got ${shifted[color]}`);
                }
            }
        }
    });

    test('a step past the end comes back to the end, and oddities to Middle', () => {
        assertSame(clampLookShift(LOOK_STEPS_EACH_WAY + 2), LOOK_STEPS_EACH_WAY, 'past the darker end should be the darker end');
        assertSame(clampLookShift(-LOOK_STEPS_EACH_WAY - 2), -LOOK_STEPS_EACH_WAY, 'past the lighter end should be the lighter end');
        assertSame(clampLookShift(1.4), 1, 'a fraction should round to its step');
        assertSame(clampLookShift(Number.NaN), 0, 'not a number should be Middle');
        assertSame(clampLookShift(Number.POSITIVE_INFINITY), 0, 'no end at all should be Middle');
    });

    test('on Light at Middle, the small headings and the hint lettering read at 4.5 to 1', () => {
        // Patrick's decision: the faint lettering on Light is made darker.
        // The small headings are `pill`, and the hint line is `mutedText`.
        for (const color of ['pill', 'mutedText'] as const) {
            const ratio = contrastRatio(Themes.light[color], Themes.light.pageBackground);
            assert(ratio >= 4.5, `Light ${color} should read at 4.5 to 1 against the page, got ${ratio.toFixed(2)}`);
        }
    });

    test('a link takes the card heading color, Letters included', () => {
        for (const name of THEME_NAMES) {
            assertSame(withLink(Themes[name]).link, Themes[name].cardTitle, `${name} link should be the card heading color`);
            const shifted = applyLookShifts(Themes[name], 2, 0);
            assertSame(withLink(shifted).link, shifted.cardTitle, `${name} link should follow the shifted card heading`);
        }
    });
}
