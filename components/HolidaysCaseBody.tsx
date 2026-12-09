// The Holidays case on the Options sheet (Options build sheet, Step 3).
//
// Day after; the federal list with Select all; the state picker, then that
// state's own days with Select all; customary; religious; and up to three
// days of the person's own. A date the app does not know shows question
// marks and is typed here, once for the whole app (Patrick, 176-new and
// 178-new).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import DateTimeControl from './DateTimeControl';
import { Theme, useTheme } from '../constants/Themes';
import { clearEnteredHolidayDate, saveEnteredHolidayDate } from '../modules/holiday-dates';
import { HOLIDAY_PLACES, placeNameOf } from '../modules/holiday-places';
import { tickedHolidayIds, withHolidayChange, type OptionSettings } from '../modules/option-cases';
import type { SavedCustomHoliday } from '../modules/reminder-types';
import {
    HOLIDAYS,
    enteredHolidayDates,
    holidayDateIn,
    holidayDateIsEditableBit,
    holidayIsHeldIn,
    type Holiday,
} from '../scheduler/holidays';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MOST_OWN_DAYS = 3;

function noonOf(year: number, month: number, day: number): Date {
    return new Date(year, month, day, 12, 0, 0, 0);
}

export default function HolidaysCaseBody({
    settings,
    onChange,
    ownDaysOnce,
}: {
    settings: OptionSettings;
    onChange: (next: OptionSettings) => void;
    /** An Appointment's own days come once; the others' every year. */
    ownDaysOnce: boolean;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const thisYear = new Date().getFullYear();
    const [year, setYear] = useState(thisYear);
    const [pickingPlace, setPickingPlace] = useState(false);
    const [typingId, setTypingId] = useState<string | null>(null);
    const [typedDraft, setTypedDraft] = useState<Date>(() => noonOf(thisYear, 0, 1));
    // The typed dates live outside the reminder; a count makes the page
    // read them again after one is saved or cleared.
    const [, setDatesRead] = useState(0);

    const ticked = new Set(tickedHolidayIds(settings));
    const ownDays = settings.customHolidays ?? [];
    const entered = enteredHolidayDates();
    const change = (part: Parameters<typeof withHolidayChange>[1]) => onChange(withHolidayChange(settings, part));

    const federal = HOLIDAYS.filter((one) => one.listCode === 'federal');
    const placeDays = HOLIDAYS.filter((one) => one.listCode === 'state' && one.placeCode === settings.holidayState);
    const customary = HOLIDAYS.filter((one) => one.listCode === 'customary');
    const religious = HOLIDAYS.filter((one) => one.listCode === 'religious');

    const setTicked = (ids: Set<string>) => change({ holidayIds: HOLIDAYS.map((one) => one.holidayIdText).filter((id) => ids.has(id)) });
    const toggle = (id: string) => {
        const next = new Set(ticked);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setTicked(next);
    };
    const selectAll = (list: readonly Holiday[]) => {
        const next = new Set(ticked);
        const allOn = list.every((one) => next.has(one.holidayIdText));
        for (const one of list) {
            if (allOn) next.delete(one.holidayIdText);
            else next.add(one.holidayIdText);
        }
        setTicked(next);
    };

    const dateWords = (holiday: Holiday): string => {
        if (!holidayIsHeldIn(holiday, year)) return '';
        const on = holidayDateIn(holiday, year, entered);
        return on === null ? '?? ??' : `${MONTHS[on.month]} ${on.day}`;
    };

    const startTyping = (holiday: Holiday) => {
        const on = holidayDateIn(holiday, year, entered);
        setTypedDraft(on === null ? noonOf(year, 0, 1) : noonOf(year, on.month, on.day));
        setTypingId(holiday.holidayIdText);
    };

    const saveTyped = async (holidayIdText: string) => {
        await saveEnteredHolidayDate(AsyncStorage, {
            holidayIdText,
            year,
            month: typedDraft.getMonth(),
            day: typedDraft.getDate(),
        });
        setTypingId(null);
        setDatesRead((n) => n + 1);
    };

    const clearTyped = async (holidayIdText: string) => {
        await clearEnteredHolidayDate(AsyncStorage, holidayIdText, year);
        setTypingId(null);
        setDatesRead((n) => n + 1);
    };

    const row = (holiday: Holiday, index: number) => {
        const on = ticked.has(holiday.holidayIdText);
        const editable = holidayDateIsEditableBit(holiday) && holidayIsHeldIn(holiday, year);
        const typing = typingId === holiday.holidayIdText;
        const hasTyped = entered.some((one) => one.holidayIdText === holiday.holidayIdText && one.year === year);
        return (
            <View key={holiday.holidayIdText} style={index > 0 ? styles.rowBorder : undefined}>
                <View style={styles.row}>
                    <TouchableOpacity style={styles.tickArea} onPress={() => toggle(holiday.holidayIdText)}>
                        <Text style={styles.tick}>{on ? '☑' : '☐'}</Text>
                        <Text style={styles.rowName}>{holiday.nameText}</Text>
                    </TouchableOpacity>
                    {editable ? (
                        <TouchableOpacity onPress={() => (typing ? setTypingId(null) : startTyping(holiday))}>
                            <Text style={styles.dateEditable}>{dateWords(holiday)}</Text>
                        </TouchableOpacity>
                    ) : (
                        <Text style={styles.dateSet}>{dateWords(holiday)}</Text>
                    )}
                </View>
                {typing && (
                    <View style={styles.typeBox}>
                        <Text style={styles.hint}>{`The date of ${holiday.nameText} in ${year}, for every reminder:`}</Text>
                        <DateTimeControl
                            mode="date"
                            value={typedDraft}
                            onChange={(d) => setTypedDraft(noonOf(year, d.getMonth(), d.getDate()))}
                        />
                        <View style={styles.buttonRow}>
                            {hasTyped && (
                                <TouchableOpacity style={styles.plainBtn} onPress={() => void clearTyped(holiday.holidayIdText)}>
                                    <Text style={styles.plainBtnText}>{"Use the app's date"}</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity style={styles.solidBtn} onPress={() => void saveTyped(holiday.holidayIdText)}>
                                <Text style={styles.solidBtnText}>Save date</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </View>
        );
    };

    const list = (title: string, holidays: readonly Holiday[], withSelectAll: boolean) => (
        <View style={styles.section}>
            <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>{title}</Text>
                {withSelectAll && holidays.length > 0 && (
                    <TouchableOpacity onPress={() => selectAll(holidays)}>
                        <Text style={styles.link}>
                            {holidays.every((one) => ticked.has(one.holidayIdText)) ? 'Clear all' : 'Select all'}
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
            <View style={styles.card}>{holidays.map(row)}</View>
        </View>
    );

    const setOwnDay = (index: number, next: SavedCustomHoliday | null) => {
        const days = [...ownDays];
        if (next === null) days.splice(index, 1);
        else days[index] = next;
        change({ customHolidays: days });
    };

    const addOwnDay = () => {
        const today = new Date();
        const fresh: SavedCustomHoliday = ownDaysOnce
            ? { name: '', month: today.getMonth(), day: today.getDate(), year: today.getFullYear() }
            : { name: '', month: today.getMonth(), day: today.getDate() };
        change({ customHolidays: [...ownDays, fresh] });
    };

    return (
        <View>
            <View style={styles.card}>
                <TouchableOpacity
                    style={styles.row}
                    onPress={() => change({ dayAfter: settings.holidayMove !== 'after' })}
                >
                    <Text style={styles.tick}>{settings.holidayMove === 'after' ? '☑' : '☐'}</Text>
                    <Text style={styles.rowName}>Day after</Text>
                </TouchableOpacity>
            </View>
            <Text style={styles.hint}>Left alone, the reminder moves to the day before.</Text>

            <View style={styles.yearRow}>
                <Text style={styles.hint}>Dates shown for</Text>
                {[thisYear, thisYear + 1].map((one) => (
                    <TouchableOpacity
                        key={one}
                        style={[styles.chip, year === one && styles.chipOn]}
                        onPress={() => {
                            setYear(one);
                            setTypingId(null);
                        }}
                    >
                        <Text style={[styles.chipText, year === one && styles.chipTextOn]}>{one}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {list('Federal', federal, true)}

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Your state</Text>
                <View style={styles.card}>
                    <TouchableOpacity style={styles.row} onPress={() => setPickingPlace(!pickingPlace)}>
                        <Text style={styles.rowName}>{placeNameOf(settings.holidayState) ?? 'Pick your state'}</Text>
                        <Text style={styles.arrow}>{pickingPlace ? '⌄' : '›'}</Text>
                    </TouchableOpacity>
                    {pickingPlace && HOLIDAY_PLACES.map((place) => (
                        <TouchableOpacity
                            key={place.code}
                            style={[styles.row, styles.rowBorder]}
                            onPress={() => {
                                change({ holidayState: place.code });
                                setPickingPlace(false);
                            }}
                        >
                            <Text style={[styles.rowName, place.code === settings.holidayState && styles.picked]}>
                                {place.name}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>
            {settings.holidayState !== undefined && !pickingPlace && (
                placeDays.length > 0
                    ? list(`${placeNameOf(settings.holidayState) ?? ''}'s own days`, placeDays, true)
                    : <Text style={styles.hint}>It has no days of its own beyond the federal and common lists.</Text>
            )}

            {list('Customary', customary, false)}
            {list('Religious', religious, false)}

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Days of your own</Text>
                <Text style={styles.hint}>
                    {ownDaysOnce ? 'Each one comes once, on its date.' : 'Each one comes every year on its date.'}
                </Text>
                {ownDays.map((one, index) => (
                    <View key={index} style={[styles.card, styles.ownDay]}>
                        <TextInput
                            style={styles.nameInput}
                            value={one.name}
                            onChangeText={(name) => setOwnDay(index, { ...one, name })}
                            placeholder="Name of the day"
                            placeholderTextColor={theme.mutedText}
                        />
                        <DateTimeControl
                            mode="date"
                            value={noonOf(one.year ?? thisYear, one.month, one.day)}
                            onChange={(d) => setOwnDay(index, ownDaysOnce
                                ? { name: one.name, month: d.getMonth(), day: d.getDate(), year: d.getFullYear() }
                                : { name: one.name, month: d.getMonth(), day: d.getDate() })}
                        />
                        <TouchableOpacity style={styles.plainBtn} onPress={() => setOwnDay(index, null)}>
                            <Text style={styles.plainBtnText}>Remove this day</Text>
                        </TouchableOpacity>
                    </View>
                ))}
                {ownDays.length < MOST_OWN_DAYS && (
                    <TouchableOpacity style={[styles.plainBtn, styles.addBtn]} onPress={addOwnDay}>
                        <Text style={styles.plainBtnText}>Add a day of your own</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        card: {
            backgroundColor: t.card,
            borderRadius: 12,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
        },
        section: { marginTop: 16, gap: 6 },
        sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
        sectionTitle: { fontSize: 17, fontWeight: '600', color: t.cardTitle },
        link: { fontSize: 15, color: t.headerButton, fontWeight: '600' },
        row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, gap: 10 },
        rowBorder: { borderTopWidth: 0.5, borderTopColor: t.cardBorder },
        tickArea: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
        tick: { fontSize: 22, color: t.cardTitle },
        rowName: { flex: 1, fontSize: 16, color: t.cardTitle },
        picked: { fontWeight: '700' },
        arrow: { fontSize: 22, color: t.settingArrow },
        dateSet: { fontSize: 15, color: t.mutedText },
        dateEditable: { fontSize: 15, color: t.headerButton, fontWeight: '600', textDecorationLine: 'underline' },
        hint: { fontSize: 15, color: t.bodyText, lineHeight: 21, marginTop: 6 },
        typeBox: { paddingHorizontal: 12, paddingBottom: 12, gap: 6 },
        buttonRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
        solidBtn: { backgroundColor: t.buttonPrimary, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
        solidBtnText: { color: t.buttonPrimaryText, fontSize: 15, fontWeight: '600' },
        plainBtn: {
            borderWidth: 1,
            borderColor: t.headerButton,
            borderRadius: 8,
            paddingVertical: 8,
            paddingHorizontal: 14,
            alignSelf: 'flex-start',
        },
        plainBtnText: { color: t.headerButton, fontSize: 15, fontWeight: '600' },
        addBtn: { marginTop: 4 },
        yearRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
        chip: {
            paddingVertical: 6,
            paddingHorizontal: 12,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: t.cardBorder,
            backgroundColor: t.chip,
        },
        chipOn: { backgroundColor: t.buttonPrimary, borderColor: t.buttonPrimary },
        chipText: { fontSize: 14, color: t.cardTitle },
        chipTextOn: { color: t.buttonPrimaryText },
        ownDay: { padding: 12, gap: 8, marginTop: 6 },
        nameInput: {
            fontSize: 16,
            color: t.bodyText,
            borderWidth: 1,
            borderColor: t.cardBorder,
            borderRadius: 8,
            paddingVertical: 8,
            paddingHorizontal: 10,
        },
    });
