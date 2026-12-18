// Holidays: its page on the Options sheet (Options made plug-in, Step 4).
//
// Day after; the federal list with Select all; the state picker, then that
// state's own days with Select all; customary; religious; and up to three
// days of the person's own. A date the app does not know shows question
// marks and is typed here, once for the whole app (Patrick, 176-new and
// 178-new), in the date row the dates screen shares (`holiday-date-row.tsx`).

import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import DateTimeControl from '../../../components/DateTimeControl';
import { useTheme } from '../../../constants/Themes';
import { Theme } from '../../../constants/theme-colors';
import { noonOn } from '../../../constants/dates';
import HolidayDateRow, { TypedDatesUnread, useEnteredHolidayDates } from './holiday-date-row';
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
    const [typingId, setTypingId] = useState<string | null>(null);
    // Which days of one's own hold typing that is not a real date, by place
    // in the list. Such typing changes nothing, and the line under the box
    // says so (finding 73).
    const [ownDayBad, setOwnDayBad] = useState<ReadonlySet<number>>(new Set());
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

    const setOwnDay = (index: number, next: SavedCustomHoliday | null) => {
        const days = [...ownDays];
        if (next === null) days.splice(index, 1);
        else days[index] = next;
        // Removing a day shifts the places below it, so the typing marks
        // start over rather than pointing at the wrong day.
        if (next === null) setOwnDayBad(new Set());
        change({ customHolidays: days });
    };

    const setOwnDayBadAt = (index: number, bad: boolean) => {
        setOwnDayBad((prev) => {
            if (prev.has(index) === bad) return prev;
            const next = new Set(prev);
            if (bad) next.add(index);
            else next.delete(index);
            return next;
        });
    };

    const addOwnDay = () => change({ customHolidays: [...ownDays, ownDayOn('', new Date(), comesOnce)] });

    // Each own day's date for the control, held steady across redraws so the
    // box is not repainted — a repaint would clear the red outline.
    const ownDayDates = useMemo(
        () => ownDays.map((one) => {
            const shown = ownDayIn(one, thisYear);
            return new Date(noonOn(shown.year, shown.month, shown.day));
        }),
        [ownDays, thisYear],
    );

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
                {ownDays.map((one, index) => {
                    return (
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
                                value={ownDayDates[index]}
                                onChange={(d) => setOwnDay(index, ownDayOn(one.name, d, comesOnce))}
                                onDateBadChange={(bad) => setOwnDayBadAt(index, bad)}
                            />
                            {ownDayBad.has(index) && (
                                <Text style={styles.hint}>
                                    The typed date is not a real one, so your day keeps the date the arrows show.
                                </Text>
                            )}
                            <TouchableOpacity style={styles.plainBtn} onPress={() => setOwnDay(index, null)}>
                                <Text style={styles.plainBtnText}>Remove this day</Text>
                            </TouchableOpacity>
                        </View>
                    );
                })}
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
        plainBtn: {
            borderWidth: 1,
            borderColor: t.link,
            borderRadius: 8,
            paddingVertical: 8,
            paddingHorizontal: 14,
            alignSelf: 'flex-start',
        },
        plainBtnText: { color: t.link, fontSize: 15, fontWeight: '600' },
        addBtn: { marginTop: 4 },
        yearLine: { marginTop: 10 },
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
