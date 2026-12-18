// One holiday's row with its date, and the box for typing that date. The
// Holidays page and the dates screen the New Year notice opens both show
// their holidays through it, so the two cannot drift apart.
//
// A typed date is kept once for the whole app, so saving or clearing one
// runs the scheduler again and every reminder with that holiday moves at
// once. The button that takes a typed date away shows once one is typed
// (Patrick, 188-new reopened). The rows watch the typed dates, so a saved,
// cleared or restored date shows at once wherever it is listed. While the
// typed dates cannot be read, a date the person types shows nothing and
// cannot be opened, and the page above says why with `TypedDatesUnread`, the
// one warning both pages show.

import { useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DateTimeControl from '../../../components/DateTimeControl';
import { useTheme } from '../../../constants/Themes';
import { Theme } from '../../../constants/theme-colors';
import { monthDayText, noonOn } from '../../../constants/dates';
import type { EnteredHolidayDate } from '../../../scheduler/inputshape';
import { appLog } from '../../app-log';
import { setAlerts } from '../../reminder-items';
import { typedDateStore } from './holiday-dates';
import {
    enteredHolidayDates,
    holidayDateIn,
    holidayDateIsEditableBit,
    holidayIsHeldIn,
    undoTypedDateWords,
    watchEnteredHolidayDates,
    type Holiday,
    type TypedDates,
} from './holiday-lists';

/** The typed dates, or not known, read again each time they are replaced. */
export function useEnteredHolidayDates(): TypedDates {
    return useSyncExternalStore(watchEnteredHolidayDates, enteredHolidayDates);
}

/** The words in place of the dates while the typed dates cannot be read. */
export function TypedDatesUnread() {
    const styles = makeStyles(useTheme());
    return (
        <Text style={styles.hint}>
            Your typed holiday dates could not be read just now. Close and reopen the app.
        </Text>
    );
}

/**
 * The date a row shows: the day, question marks, or nothing in a year it is
 * not held. While the typed dates cannot be read, a date the person types
 * shows nothing; a set date needs no typed one, so it still shows.
 */
function dateWordsOf(holiday: Holiday, year: number, typed: TypedDates): string {
    if (!holidayIsHeldIn(holiday, year)) return '';
    if (!typed.knownBit && holidayDateIsEditableBit(holiday)) return '';
    const on = typed.knownBit ? holidayDateIn(holiday, year, typed.dates) : holidayDateIn(holiday, year);
    return on === null ? '?? ??' : monthDayText(on.month, on.day);
}

export default function HolidayDateRow({
    holiday,
    year,
    leading,
    typing,
    onTypingChange,
}: {
    holiday: Holiday;
    year: number;
    /** What sits before the date: the tick and the name, or the name alone. */
    leading: ReactNode;
    /** Whether this row's typing box is open. One is open at a time, so the screen keeps which. */
    typing: boolean;
    onTypingChange: (typing: boolean) => void;
}) {
    const styles = makeStyles(useTheme());
    const typed = useEnteredHolidayDates();
    const editable = holidayDateIsEditableBit(holiday) && holidayIsHeldIn(holiday, year) && typed.knownBit;
    const words = dateWordsOf(holiday, year, typed);
    return (
        <View>
            <View style={styles.row}>
                {leading}
                {editable ? (
                    <TouchableOpacity onPress={() => onTypingChange(!typing)}>
                        <Text style={styles.dateEditable}>{words}</Text>
                    </TouchableOpacity>
                ) : (
                    <Text style={styles.dateSet}>{words}</Text>
                )}
            </View>
            {typing && editable && typed.knownBit && (
                <TypingBox holiday={holiday} year={year} entered={typed.dates} onClose={() => onTypingChange(false)} />
            )}
        </View>
    );
}

// Opened fresh each time, so it starts from the date the row shows then.
function TypingBox({
    holiday,
    year,
    entered,
    onClose,
}: {
    holiday: Holiday;
    year: number;
    entered: readonly EnteredHolidayDate[];
    onClose: () => void;
}) {
    const styles = makeStyles(useTheme());
    // The date the person has set: the one already entered, or what they turn
    // or type here. A holiday still showing question marks starts with none,
    // and Save date hands nothing over until there is one (finding 73).
    const [draft, setDraft] = useState<Date | null>(() => {
        const on = holidayDateIn(holiday, year, entered);
        return on === null ? null : new Date(noonOn(year, on.month, on.day));
    });
    const [typedOk, setTypedOk] = useState(true);
    // With no date set, the arrows show the year's first day as a place to
    // turn from. Held steady across redraws, so the box is not repainted.
    const shown = useMemo(() => draft ?? new Date(noonOn(year, 0, 1)), [draft, year]);
    const undoWords = undoTypedDateWords(holiday, year, entered);

    const afterChange = async () => {
        onClose();
        await setAlerts();
        void appLog.appLine({ at: Date.now(), what: 'settings-change', which: 'holiday-date' });
    };
    const save = async () => {
        if (!typedOk) {
            Alert.alert('Check Date', 'The typed date is not a real one. Fix the box outlined in red, then tap Save date.');
            return;
        }
        if (draft === null) {
            Alert.alert('No Date Yet', 'This holiday has no date yet. Turn the arrows or type its date, then tap Save date.');
            return;
        }
        const saved = await typedDateStore.save({
            holidayIdText: holiday.holidayIdText,
            year,
            month: draft.getMonth(),
            day: draft.getDate(),
        });
        if (saved) await afterChange();
    };
    const undo = async () => {
        if (await typedDateStore.clear(holiday.holidayIdText, year)) await afterChange();
    };

    return (
        <View style={styles.typeBox}>
            <Text style={styles.hint}>{`The date of ${holiday.nameText} in ${year}, for every reminder:`}</Text>
            <DateTimeControl
                mode="date"
                value={shown}
                onChange={(d) => setDraft(new Date(noonOn(year, d.getMonth(), d.getDate())))}
                onValidityChange={setTypedOk}
            />
            <View style={styles.buttonRow}>
                {undoWords !== undefined && (
                    <TouchableOpacity style={styles.plainBtn} onPress={() => void undo()}>
                        <Text style={styles.plainBtnText}>{undoWords}</Text>
                    </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.solidBtn} onPress={() => void save()}>
                    <Text style={styles.solidBtnText}>Save date</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10 },
        dateSet: { fontSize: 15, color: t.mutedText },
        dateEditable: { fontSize: 15, color: t.link, fontWeight: '600', textDecorationLine: 'underline' },
        typeBox: { paddingBottom: 12, gap: 6 },
        hint: { fontSize: 15, color: t.bodyText, lineHeight: 21 },
        buttonRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
        solidBtn: { backgroundColor: t.buttonPrimary, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
        solidBtnText: { color: t.buttonPrimaryText, fontSize: 15, fontWeight: '600' },
        plainBtn: { borderWidth: 1, borderColor: t.link, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
        plainBtnText: { color: t.link, fontSize: 15, fontWeight: '600' },
    });
