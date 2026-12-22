// Holidays: its page on the Options sheet (Options made plug-in, Step 4).
//
// Day after; the federal list with Select all; the state picker, then that
// state's own days with Select all; customary; religious; and up to three
// days of the person's own. A date the app does not know shows question
// marks and is typed here, once for the whole app (Patrick, 176-new and
// 178-new), in the date row the dates screen shares (`holiday-date-row.tsx`).
//
// A day of one's own is a row with its name and date, as a holiday is
// (Patrick). Its date opens its draft, which has its own Save, as the Edit
// page and Save date do: the name and date change nothing until Save, a
// day with no name or a date that is not a real one gets the Edit page's
// own Save message, from `save-messages.ts`, and Save closes the
// draft back into the row. One box is open on the page at a time, so
// opening another drops a draft left unsaved, as leaving the page does.
// "Add a day of your own" opens an empty draft, which joins the list as a
// row at its Save.

import { useMemo, useState } from 'react';
import { Keyboard, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import DateTimeControl from '../../../components/DateTimeControl';
import { warnNameMissing, warnTypedDateNotReal } from '../../../components/save-messages';
import { useTheme } from '../../../constants/Themes';
import { Theme } from '../../../constants/theme-colors';
import { dateTextIn, noonOn } from '../../../constants/dates';
import HolidayDateRow, { DateLine, HolidayButton, HolidayButtonRow, TypedDatesUnread, useEnteredHolidayDates } from './holiday-date-row';
import { HOLIDAY_PLACES, placeNameOf } from './holiday-places';
import type { OptionPageProps } from '../option-shape';
import {
    MOST_OWN_DAYS,
    ownDayOn,
    tickedHolidayIds,
    withHolidayChange,
    type HolidayChange,
    type HolidaysValue,
    type SavedCustomHoliday,
} from './meaning';
import { HOLIDAYS, ownDayIn, type Holiday } from './holiday-lists';

export default function HolidaysPage({ value, onChange, kindFacts }: OptionPageProps<HolidaysValue>) {
    const { comesOnce } = kindFacts;
    const theme = useTheme();
    const styles = makeStyles(theme);
    // The page shows and takes this year's dates only (Patrick, 181-new).
    const thisYear = new Date().getFullYear();
    const [pickingPlace, setPickingPlace] = useState(false);
    // The one box open on the page: a holiday's by its id, a day of one's
    // own's by its place in the list, or a new day's draft.
    const [typingId, setTypingId] = useState<string | null>(null);
    const ownDayId = (index: number) => `own-${index}`;
    const NEW_OWN_DAY = 'own-new';
    const typed = useEnteredHolidayDates();

    const ticked = new Set(tickedHolidayIds(value));
    const ownDays = useMemo(() => value.customHolidays ?? [], [value.customHolidays]);
    const change = (part: HolidayChange) => onChange(withHolidayChange(value, part));

    const federal = HOLIDAYS.filter((one) => one.listCode === 'federal');
    const placeDays = HOLIDAYS.filter((one) => one.listCode === 'state' && one.placeCode === value.holidayState);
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

    const row = (holiday: Holiday, index: number) => {
        const on = ticked.has(holiday.holidayIdText);
        return (
            <View key={holiday.holidayIdText} style={[styles.inset, index > 0 && styles.rowBorder]}>
                <HolidayDateRow
                    holiday={holiday}
                    year={thisYear}
                    leading={
                        <TouchableOpacity style={styles.tickArea} onPress={() => toggle(holiday.holidayIdText)}>
                            <Text style={styles.tick}>{on ? '☑' : '☐'}</Text>
                            <Text style={styles.rowName}>{holiday.nameText}</Text>
                        </TouchableOpacity>
                    }
                    typing={typingId === holiday.holidayIdText}
                    onTypingChange={(open) => setTypingId(open ? holiday.holidayIdText : null)}
                />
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

    // Save and Remove close the draft, so the day shows as its row again.
    const setOwnDay = (index: number, next: SavedCustomHoliday | null) => {
        const days = [...ownDays];
        if (next === null) days.splice(index, 1);
        else days[index] = next;
        setTypingId(null);
        change({ customHolidays: days });
    };

    const addOwnDay = (day: SavedCustomHoliday) => {
        setTypingId(null);
        change({ customHolidays: [...ownDays, day] });
    };

    const adding = typingId === NEW_OWN_DAY;

    const ownDayRow = (one: SavedCustomHoliday, index: number) => {
        const open = typingId === ownDayId(index);
        return (
            <View key={index} style={[styles.inset, index > 0 && styles.rowBorder]}>
                <DateLine
                    leading={<Text style={styles.rowName}>{one.name}</Text>}
                    words={dateTextIn(ownDayIn(one, thisYear), thisYear)}
                    onPress={() => setTypingId(open ? null : ownDayId(index))}
                />
                {open && (
                    <OwnDayDraft
                        start={one}
                        year={thisYear}
                        comesOnce={comesOnce}
                        onSave={(day) => setOwnDay(index, day)}
                        onRemove={() => setOwnDay(index, null)}
                    />
                )}
            </View>
        );
    };

    return (
        <View>
            <View style={styles.card}>
                <TouchableOpacity
                    style={styles.row}
                    onPress={() => change({ dayAfter: value.holidayMove !== 'after' })}
                >
                    <Text style={styles.tick}>{value.holidayMove === 'after' ? '☑' : '☐'}</Text>
                    <Text style={styles.rowName}>Day after</Text>
                </TouchableOpacity>
            </View>
            <Text style={styles.hint}>Left alone, the reminder moves to the day before.</Text>

            <Text style={[styles.hint, styles.yearLine]}>{`Dates shown are for ${thisYear}.`}</Text>
            {!typed.knownBit && <TypedDatesUnread />}

            {list('Federal', federal, true)}

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Your state</Text>
                <View style={styles.card}>
                    <TouchableOpacity style={styles.row} onPress={() => setPickingPlace(!pickingPlace)}>
                        <Text style={styles.rowName}>{placeNameOf(value.holidayState) ?? 'Pick your state'}</Text>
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
                            <Text style={[styles.rowName, place.code === value.holidayState && styles.picked]}>
                                {place.name}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>
            {value.holidayState !== undefined && !pickingPlace && (
                placeDays.length > 0
                    ? list(`${placeNameOf(value.holidayState) ?? ''}'s own days`, placeDays, true)
                    : <Text style={styles.hint}>It has no days of its own beyond the federal and common lists.</Text>
            )}

            {list('Customary', customary, false)}
            {list('Religious', religious, false)}

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Days of your own</Text>
                <Text style={styles.hint}>
                    {comesOnce ? 'Each one comes once, on its date.' : 'Each one comes every year on its date.'}
                </Text>
                {(ownDays.length > 0 || adding) && (
                    <View style={styles.card}>
                        {ownDays.map(ownDayRow)}
                        {adding && (
                            <View style={[styles.inset, styles.newOwnDay, ownDays.length > 0 && styles.rowBorder]}>
                                <OwnDayDraft
                                    start={ownDayOn('', new Date(), comesOnce)}
                                    year={thisYear}
                                    comesOnce={comesOnce}
                                    onSave={addOwnDay}
                                    onRemove={() => setTypingId(null)}
                                />
                            </View>
                        )}
                    </View>
                )}
                {!adding && ownDays.length < MOST_OWN_DAYS && (
                    <HolidayButton label="Add a day of your own" style={styles.addBtn} onPress={() => setTypingId(NEW_OWN_DAY)} />
                )}
            </View>
        </View>
    );
}

/**
 * One day of the person's own, as a draft under its row: its name and date
 * change nothing until Save. The draft keeps the day as saved until its date is turned or
 * typed, so a day the year lacks, such as February 29, is not quietly saved
 * as the 28th the arrows show.
 */
function OwnDayDraft({
    start,
    year,
    comesOnce,
    onSave,
    onRemove,
}: {
    start: SavedCustomHoliday;
    year: number;
    comesOnce: boolean;
    onSave: (day: SavedCustomHoliday) => void;
    onRemove: () => void;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const [draft, setDraft] = useState<SavedCustomHoliday>(start);
    const [typedOk, setTypedOk] = useState(true);
    // The date for the control, held steady while only the name changes, so
    // the box is not repainted — a repaint would clear the red outline.
    const { month, day, year: ownYear } = draft;
    const shown = useMemo(() => {
        const on = ownDayIn({ month, day, year: ownYear }, year);
        return new Date(noonOn(on.year, on.month, on.day));
    }, [month, day, ownYear, year]);

    const save = () => {
        Keyboard.dismiss();
        // A row with no name would be blank, so a day needs one, as on Edit.
        if (!draft.name.trim()) {
            warnNameMissing();
            return;
        }
        if (!typedOk) {
            warnTypedDateNotReal();
            return;
        }
        onSave(draft);
    };

    return (
        <View style={styles.ownDay}>
            <TextInput
                style={styles.nameInput}
                value={draft.name}
                onChangeText={(name) => setDraft((was) => ({ ...was, name }))}
                placeholder="Name of the day"
                placeholderTextColor={theme.mutedText}
            />
            <DateTimeControl
                mode="date"
                value={shown}
                onChange={(d) => setDraft((was) => ownDayOn(was.name, d, comesOnce))}
                onValidityChange={setTypedOk}
            />
            <HolidayButtonRow>
                <HolidayButton label="Remove this day" onPress={onRemove} />
                <HolidayButton label="Save" solid onPress={save} />
            </HolidayButtonRow>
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
        link: { fontSize: 15, color: t.link, fontWeight: '600' },
        row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, gap: 10 },
        rowBorder: { borderTopWidth: 0.5, borderTopColor: t.cardBorder },
        tickArea: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
        tick: { fontSize: 22, color: t.cardTitle },
        rowName: { flex: 1, fontSize: 16, color: t.cardTitle },
        picked: { fontWeight: '700' },
        arrow: { fontSize: 22, color: t.settingArrow },
        // A holiday's row sits in from the card's edge, as the other rows do.
        inset: { paddingHorizontal: 12 },
        hint: { fontSize: 15, color: t.bodyText, lineHeight: 21, marginTop: 6 },
        addBtn: { marginTop: 4, alignSelf: 'flex-start' },
        yearLine: { marginTop: 10 },
        // A draft sits under its row, as a holiday's typing box does.
        ownDay: { paddingBottom: 12, gap: 8 },
        // A new day's draft has no row above it, so it takes the row's room.
        newOwnDay: { paddingTop: 10 },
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
