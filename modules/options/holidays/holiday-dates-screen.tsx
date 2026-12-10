// The short page of date boxes the New Year notice opens with "Enter dates"
// (Options build sheet, Step 6).
//
// It lists the ticked holidays that had no date for this year when it
// opened, and keeps them listed as their dates are saved, so each one can be
// checked. A date is saved once for the whole app, as on the Holidays page,
// and the scheduler runs again so every reminder moves for it.
//
// Its address is `app/holiday-dates.tsx`, a stand-in that hands off to this
// file, because the app keeps its screens' addresses in `app/`.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DateTimeControl from '../../../components/DateTimeControl';
import { Theme, useTheme } from '../../../constants/Themes';
import { saveEnteredHolidayDate } from './holiday-dates';
import { loadReminderItems } from '../../reminder-items';
import { enteredHolidayDates, holidayDateIn, type Holiday } from './holiday-lists';
import { dayKeyOf, newYearNoticeHolidays } from './new-year';
import { runScheduler } from '../../../scheduler/scheduler';
import { warnIfFull } from '../../../scheduler/warn';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function noonOf(year: number, month: number, day: number): Date {
    return new Date(year, month, day, 12, 0, 0, 0);
}

export default function HolidayDatesScreen() {
    const router = useRouter();
    const theme = useTheme();
    const styles = makeStyles(theme);
    const year = new Date().getFullYear();

    const [holidays, setHolidays] = useState<Holiday[] | null>(null);
    const [typingId, setTypingId] = useState<string | null>(null);
    const [typedDraft, setTypedDraft] = useState<Date>(() => noonOf(year, 0, 1));
    // The typed dates live outside this page; a count makes it read them again.
    const [, setDatesRead] = useState(0);

    useEffect(() => {
        let cancelled = false;
        void (async () => {
            const now = new Date();
            const missing = newYearNoticeHolidays({
                items: await loadReminderItems(),
                year: now.getFullYear(),
                enteredList: enteredHolidayDates(),
                todayKey: dayKeyOf(now),
                laterDayKey: null,
            });
            if (!cancelled) setHolidays(missing);
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const entered = enteredHolidayDates();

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
        warnIfFull(await runScheduler());
    };

    return (
        <View style={styles.overlay}>
            <View style={styles.card}>
                <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
                    <Text style={styles.title}>{`Holiday Dates for ${year}`}</Text>
                    <Text style={styles.hint}>
                        Tap the question marks to pick each date. A date is used by every reminder with that holiday ticked.
                    </Text>
                    {holidays !== null && holidays.length === 0 && (
                        <Text style={styles.hint}>Every ticked holiday has its date.</Text>
                    )}
                    {(holidays ?? []).map((holiday, index) => {
                        const on = holidayDateIn(holiday, year, entered);
                        const typing = typingId === holiday.holidayIdText;
                        return (
                            <View key={holiday.holidayIdText} style={index > 0 ? styles.rowBorder : undefined}>
                                <View style={styles.row}>
                                    <Text style={styles.rowName}>{holiday.nameText}</Text>
                                    <TouchableOpacity
                                        onPress={() => (typing ? setTypingId(null) : startTyping(holiday))}
                                    >
                                        <Text style={styles.dateEditable}>
                                            {on === null ? '?? ??' : `${MONTHS[on.month]} ${on.day}`}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                                {typing && (
                                    <View style={styles.typeBox}>
                                        <DateTimeControl
                                            mode="date"
                                            value={typedDraft}
                                            onChange={(d) => setTypedDraft(noonOf(year, d.getMonth(), d.getDate()))}
                                        />
                                        <View style={styles.buttonRow}>
                                            <TouchableOpacity
                                                style={styles.solidBtn}
                                                onPress={() => void saveTyped(holiday.holidayIdText)}
                                            >
                                                <Text style={styles.solidBtnText}>Save date</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                )}
                            </View>
                        );
                    })}
                    <TouchableOpacity style={styles.doneBtn} onPress={() => router.back()}>
                        <Text style={styles.doneBtnText}>Done</Text>
                    </TouchableOpacity>
                </ScrollView>
            </View>
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        overlay: {
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.4)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
        },
        card: {
            backgroundColor: t.card,
            borderRadius: 12,
            padding: 16,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
            width: '100%',
            maxHeight: '90%',
        },
        scroll: { flexGrow: 0 },
        title: { fontSize: 18, fontWeight: '600', color: t.cardTitle, marginBottom: 6 },
        hint: { fontSize: 15, color: t.bodyText, lineHeight: 21, marginBottom: 8 },
        row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10 },
        rowBorder: { borderTopWidth: 0.5, borderTopColor: t.cardBorder },
        rowName: { flex: 1, fontSize: 16, color: t.cardTitle },
        dateEditable: { fontSize: 15, color: t.headerButton, fontWeight: '600', textDecorationLine: 'underline' },
        typeBox: { paddingBottom: 12, gap: 6 },
        buttonRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
        solidBtn: { backgroundColor: t.buttonPrimary, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
        solidBtnText: { color: t.buttonPrimaryText, fontSize: 15, fontWeight: '600' },
        doneBtn: {
            backgroundColor: t.buttonNeutral,
            borderWidth: 1,
            borderColor: t.buttonNeutralBorder,
            padding: 12,
            borderRadius: 8,
            alignItems: 'center',
            marginTop: 12,
        },
        doneBtnText: { color: t.buttonNeutralText, fontWeight: '600' },
    });
