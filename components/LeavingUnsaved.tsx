// Leaving a page with changes not saved.
//
// A page with a Save says here whether it holds a change its Save has not
// kept. While it does, nothing takes the page away without asking first:
// its Back, its Cancel and the phone's own back button all meet the one
// pop-up, which stays on the page or leaves it. The stop is the navigator's
// own, so a way of leaving the page that is added later is stopped as well,
// with nobody having to remember it.
//
// The page calls `leaveFreely` before it leaves by itself, after its Save or
// when the app closes it, since there is then nothing to ask.

import { usePreventRemove } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Keyboard } from 'react-native';
import { Cover } from './Cover';
import { PopupWords } from './lettering';
import { Popup } from './Popup';

/** The pop-up's own words, the same on every page that asks. */
const TITLE = 'Leave This Page?';
const STAY = 'Stay';
const LEAVE = 'Leave';

/**
 * The check for one page. `unsaved` is whether the page holds a change not
 * saved; `words` is the page's sentence saying so. The answer is the pop-up,
 * for the page to draw, and `leaveFreely`.
 */
export function useLeavingUnsaved(unsaved: boolean, words: string): {
    leavingCheck: ReactNode;
    leaveFreely: () => void;
} {
    // True once the page may go without being asked: the person chose Leave,
    // or the page is leaving by itself.
    const [free, setFree] = useState(false);
    // The way out that was stopped, kept while the pop-up asks.
    const [goOn, setGoOn] = useState<(() => void) | null>(null);

    const stopAsking = usePreventRemove(unsaved && !free, ({ repeat }) => {
        // The keyboard goes away first, so it cannot sit over the pop-up.
        Keyboard.dismiss();
        setGoOn(() => repeat);
    });

    const leaveFreely = useCallback(() => {
        stopAsking();
        setFree(true);
    }, [stopAsking]);

    const leavingCheck = (
        <Cover visible={goOn !== null}>
            <Popup
                title={TITLE}
                quiet={LEAVE}
                onQuiet={() => {
                    setGoOn(null);
                    setFree(true);
                    goOn?.();
                }}
                solid={STAY}
                onSolid={() => setGoOn(null)}
            >
                <PopupWords>{words}</PopupWords>
            </Popup>
        </Cover>
    );

    return { leavingCheck, leaveFreely };
}
