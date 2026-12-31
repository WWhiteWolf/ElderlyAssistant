// Leaving a page with changes not saved.
//
// A page with a Save says here whether it holds a change its Save has not
// kept. While it does, nothing takes the page away without asking first:
// its Back, its Cancel and the phone's own back button all meet the one
// pop-up, which offers Leave or Save. Save there is the page's own Save, so
// the person does not go back into the page to save. The stop is the
// navigator's own, so a way of leaving the page that is added later is
// stopped as well, with nobody having to remember it.
//
// The page calls `leaveFreely` before it leaves by itself, after its Save,
// since there is then nothing to ask.

import { usePreventRemove } from 'expo-router';
import { useCallback, useState } from 'react';
import { Keyboard } from 'react-native';
import { Cover } from './Cover';
import { PopupWords } from './lettering';
import { Popup } from './Popup';

/** The pop-up's own words, the same on every page that asks. */
const TITLE = 'Save Before Leaving?';
const LEAVE = 'Leave';
const SAVE = 'Save';

/** A way out that was stopped, and what the pop-up's two buttons do about it. */
export interface StoppedLeaving {
    /** True while a way out is stopped and the pop-up asks. */
    asking: boolean;
    /** Leave: the way out that was stopped is carried on with. */
    leave: () => void;
    /**
     * Save: the way out that was stopped is let go, since Save leaves the page
     * its own way once it has saved, and stays on the page when one of its
     * checks stops it.
     */
    letGo: () => void;
}

/**
 * The check for one page. `unsaved` is whether the page holds a change not
 * saved. The answer is `stopped`, which the page hands to `LeavingUnsaved`
 * below, and `leaveFreely`.
 */
export function useLeavingUnsaved(unsaved: boolean): {
    stopped: StoppedLeaving;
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

    const stopped: StoppedLeaving = {
        asking: goOn !== null,
        leave: () => {
            setGoOn(null);
            setFree(true);
            goOn?.();
        },
        letGo: () => setGoOn(null),
    };

    return { stopped, leaveFreely };
}

/**
 * The pop-up, drawn by the page. `words` is the page's sentence saying what
 * is not saved; `onSave` is the page's own Save, which makes its checks,
 * saves, and leaves as it does from the page.
 */
export function LeavingUnsaved({ stopped, words, onSave }: {
    stopped: StoppedLeaving;
    words: string;
    onSave: () => void;
}) {
    return (
        <Cover visible={stopped.asking}>
            <Popup
                title={TITLE}
                quiet={LEAVE}
                onQuiet={stopped.leave}
                solid={SAVE}
                onSolid={() => {
                    stopped.letGo();
                    onSave();
                }}
            >
                <PopupWords>{words}</PopupWords>
            </Popup>
        </Cover>
    );
}
