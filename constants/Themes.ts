import { createContext, createElement, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance } from 'react-native';
import { savedOrSaid } from '../modules/not-saved';
import { phoneStorage } from '../modules/phone-storage';
import { SAVED } from './saved-names';
import {
    applyLookShifts,
    clampLookShift,
    DEFAULT_THEME,
    LookShift,
    Theme,
    ThemeName,
    Themes,
    withLink,
} from './theme-colors';

// The saving, reading and live switching of the person's look choices: the
// theme, the pop-up style, and each theme's own Letters and Page. The colors
// themselves, and the sums behind Letters and Page, are in theme-colors.ts,
// which this file reads. ThemeProvider (wrapped around the app in
// app/_layout.tsx) holds the active choices, saves them on the phone, and
// re-renders every page when they change.

const DEFAULT_POPUP_STYLE: PopupStyle = 'match';

export type PopupStyle = 'match' | 'phone';

// Each theme keeps its own Letters and Page (#117-new).
const LETTERING_STORAGE_KEYS: Record<ThemeName, string> = {
    light: SAVED.letteringLight.name,
    dark: SAVED.letteringDark.name,
};
const PAGE_STORAGE_KEYS: Record<ThemeName, string> = {
    light: SAVED.pageLight.name,
    dark: SAVED.pageDark.name,
};

type LookByTheme = Record<ThemeName, LookShift>;

const MIDDLE_LOOK: LookByTheme = { light: 0, dark: 0 };

function parseLookShift(raw: string | null): LookShift {
    if (raw == null || raw === '') return 0;
    return clampLookShift(Number(raw));
}

async function readLookByTheme(keys: Record<ThemeName, string>): Promise<LookByTheme> {
    return {
        light: parseLookShift(await phoneStorage.getItem(keys.light)),
        dark: parseLookShift(await phoneStorage.getItem(keys.dark)),
    };
}

interface SavedLook {
    themeName: ThemeName;
    popupStyle: PopupStyle;
    lettering: LookByTheme;
    page: LookByTheme;
}

/** The look as it is saved, the whole of it, with the app's own for what was never chosen. */
async function readSavedLook(): Promise<SavedLook> {
    const theme = await phoneStorage.getItem(SAVED.theme.name);
    const popup = await phoneStorage.getItem(SAVED.popupStyle.name);
    return {
        themeName: theme === 'light' || theme === 'dark' ? theme : DEFAULT_THEME,
        popupStyle: popup === 'match' || popup === 'phone' ? popup : DEFAULT_POPUP_STYLE,
        lettering: await readLookByTheme(LETTERING_STORAGE_KEYS),
        page: await readLookByTheme(PAGE_STORAGE_KEYS),
    };
}

/**
 * Tell the phone which style its own pieces (Alert pop-ups, the share sheet,
 * the file picker) use: the app's theme when the pop-ups match the app, and
 * otherwise the phone's own setting, which the phone calls 'unspecified'.
 */
function setPhonePiecesStyle(popupStyle: PopupStyle, themeName: ThemeName): void {
    Appearance.setColorScheme(popupStyle === 'match' ? themeName : 'unspecified');
}

interface ThemeControls {
    themeName: ThemeName;
    setThemeName: (name: ThemeName) => void;
    popupStyle: PopupStyle;
    setPopupStyle: (style: PopupStyle) => void;
    letteringShift: LookShift;
    setLetteringShift: (n: LookShift) => void;
    pageShift: LookShift;
    setPageShift: (n: LookShift) => void;
    /** Read the saved look again after a full restore. */
    reloadPreferences: () => Promise<void>;
    /** False until the saved theme and popup-style choices have been read. */
    preferencesReady: boolean;
}

const ThemeContext = createContext<ThemeControls | null>(null);

// No JSX here on purpose — this is a .ts file, so the provider is built
// with createElement instead.
export function ThemeProvider({ children }: { children: ReactNode }) {
    const [themeName, setThemeNameState] = useState<ThemeName>(DEFAULT_THEME);
    const [popupStyle, setPopupStyleState] = useState<PopupStyle>(DEFAULT_POPUP_STYLE);
    const [letteringByTheme, setLetteringByTheme] = useState<LookByTheme>(MIDDLE_LOOK);
    const [pageByTheme, setPageByTheme] = useState<LookByTheme>(MIDDLE_LOOK);
    const [preferencesReady, setPreferencesReady] = useState(false);

    const letteringShift = letteringByTheme[themeName];
    const pageShift = pageByTheme[themeName];

    // Show the whole look as it is saved. When any of it cannot be read, what
    // is showing stays.
    const reloadPreferences = useCallback(async () => {
        try {
            const look = await readSavedLook();
            setThemeNameState(look.themeName);
            setPopupStyleState(look.popupStyle);
            setLetteringByTheme(look.lettering);
            setPageByTheme(look.page);
            // Set before the health notice can run, so Alert styling is right.
            setPhonePiecesStyle(look.popupStyle, look.themeName);
        } catch (problem) {
            console.error(problem);
        }
    }, []);

    // Load the saved choices once at startup. Until they arrive the app
    // draws DEFAULT_THEME, under the launch picture: app/_layout.tsx holds
    // the picture up until preferencesReady, so a saved dark theme never
    // flashes light.
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- nothing is set until the look has been read
        void reloadPreferences().finally(() => setPreferencesReady(true));
    }, [reloadPreferences]);

    // The phone's own pieces follow each change of theme or pop-up style.
    useEffect(() => {
        setPhonePiecesStyle(popupStyle, themeName);
    }, [themeName, popupStyle]);

    // A choice shows at once. When it could not be saved, the look goes back to
    // the one that is, before the person is told.
    const keep = (savedName: string, value: string, show: () => void) => {
        void savedOrSaid(async () => {
            show();
            try {
                await phoneStorage.setItem(savedName, value);
            } catch (problem) {
                await reloadPreferences();
                throw problem;
            }
        });
    };

    const setThemeName = (name: ThemeName) => {
        keep(SAVED.theme.name, name, () => setThemeNameState(name));
    };
    const setPopupStyle = (style: PopupStyle) => {
        keep(SAVED.popupStyle.name, style, () => setPopupStyleState(style));
    };
    const setLetteringShift = (n: LookShift) => {
        const next = clampLookShift(n);
        keep(LETTERING_STORAGE_KEYS[themeName], String(next), () =>
            setLetteringByTheme((prev) => ({ ...prev, [themeName]: next })));
    };
    const setPageShift = (n: LookShift) => {
        const next = clampLookShift(n);
        keep(PAGE_STORAGE_KEYS[themeName], String(next), () =>
            setPageByTheme((prev) => ({ ...prev, [themeName]: next })));
    };

    return createElement(
        ThemeContext.Provider,
        {
            value: {
                themeName,
                setThemeName,
                popupStyle,
                setPopupStyle,
                letteringShift,
                setLetteringShift,
                pageShift,
                setPageShift,
                reloadPreferences,
                preferencesReady,
            },
        },
        children,
    );
}

// Pages call this to get the active theme; they re-render live when it
// changes. Falls back to DEFAULT_THEME if the provider isn't mounted.
export function useTheme(): Theme {
    const ctx = useContext(ThemeContext);
    const name = ctx ? ctx.themeName : DEFAULT_THEME;
    const lettering = ctx ? ctx.letteringShift : 0;
    const page = ctx ? ctx.pageShift : 0;
    return useMemo(
        () => withLink(applyLookShifts(Themes[name], lettering, page)),
        [name, lettering, page],
    );
}

// Settings' Appearance section uses this to read AND change the choices.
export function useThemeControls(): ThemeControls {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useThemeControls must be used inside ThemeProvider');
    return ctx;
}
