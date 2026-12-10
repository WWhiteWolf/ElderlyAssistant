// One holiday's row with its date, and the box for typing that date. The
// Holidays page and the dates screen the New Year notice opens both show
// their holidays through it, so the two cannot drift apart.
//
// A typed date is kept once for the whole app, so saving or clearing one
// runs the scheduler again and every reminder with that holiday moves at
// once. The button that takes a typed date away shows once one is typed
// (Patrick, 188-new reopened). The rows watch the typed dates, so a saved,
// cleared or restored date shows at once wherever it is listed.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DateTimeControl from '../../../components/DateTimeControl';
import { Theme, useTheme } from '../../../constants/Themes';
import { MONTH_NAMES } from '../../../constants/dates';
import type { EnteredHolidayDate } from '../../../scheduler/inputshape';
import { runScheduler } from '../../../scheduler/scheduler';
import { warnIfFull } from '../../../scheduler/warn';
import { clearEnteredHolidayDate, saveEnteredHolidayDate } from './holiday-dates';
import {
    enteredHolidayDates,
    holidayDateIn,
    holidayDateIsEditableBit,
    holidayIsHeldIn,
    undoTypedDateWords,
    watchEnteredHolidayDates,
    type Holiday,
} from './holiday-lists';

/** A day at noon, so the date picker shows the same day in any time zone. */
export function noonOf(year: number, month: number, day: number): Date {
    return new Date(year, month, day, 12, 0, 0, 0);
}

/** The typed dates, read again each time they are replaced. */
export function useEnteredHolidayDates(): readonly EnteredHolidayDate[] {
    return useSyncExternalStore(watchEnteredHolidayDates, enteredHolidayDates);
}

/** The date a row shows: the day, question marks, or nothing in a year it is not held. */
function dateWordsOf(holiday: Holiday, year: number, entered: readonly EnteredHolidayDate[]): string {
    if (!holidayIsHeldIn(holiday, year)) return '';
    const on = holidayDateIn(holiday, year, entered);
    return on === null ? '?? ??' : `${MONTH_NAMES[on.month]} ${on.day}`;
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
    const entered = useEnteredHolidayDates();
    const editable = holidayDateIsEditableBit(holiday) && holidayIsHeldIn(holiday, year);
    const words = dateWordsOf(holiday, year, entered);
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
            {typing && editable && (
                <TypingBox holiday={holiday} year={year} entered={entered} onClose={() => onTypingChange(false)} />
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
    const [draft, setDraft] = useState<Date>(() => {
        const on = holidayDateIn(holiday, year, entered);
        return on === null ? noonOf(year, 0, 1) : noonOf(year, on.month, on.day);
    });
    const undoWords = undoTypedDateWords(holiday, year, entered);

    const afterChange = async () => {
        onClose();
        warnIfFull(await runScheduler());
    };
    const save = async () => {
        await saveEnteredHolidayDate(AsyncStorage, {
            holidayIdText: holiday.holidayIdText,
            year,
            month: draft.getMonth(),
            day: draft.getDate(),
        });
        await afterChange();
    };
    const undo = async () => {
        await clearEnteredHolidayDate(AsyncStorage, holiday.holidayIdText, year);
        await afterChange();
    };

    return (
        <View style={styles.typeBox}>
            <Text style={styles.hint}>{`The date of ${holiday.nameText} in ${year}, for every reminder:`}</Text>
            <DateTimeControl
                mode="date"
                value={draft}
                onChange={(d) => setDraft(noonOf(year, d.getMonth(), d.getDate()))}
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
        dateEditable: { fontSize: 15, color: t.headerButton, fontWeight: '600', textDecorationLine: 'underline' },
        typeBox: { paddingBottom: 12, gap: 6 },
        hint: { fontSize: 15, color: t.bodyText, lineHeight: 21 },
        buttonRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
        solidBtn: { backgroundColor: t.buttonPrimary, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
        solidBtnText: { color: t.buttonPrimaryText, fontSize: 15, fontWeight: '600' },
        plainBtn: { borderWidth: 1, borderColor: t.headerButton, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
        plainBtnText: { color: t.headerButton, fontSize: 15, fontWeight: '600' },
    });
