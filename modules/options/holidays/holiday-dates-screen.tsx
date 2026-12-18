// The short page of date boxes the New Year notice opens with "Enter dates"
// (Options build sheet, Step 6).
//
// It lists the ticked holidays that had no date for this year when it
// opened, and keeps them listed as their dates are saved, so each one can be
// checked. Each holiday is shown in the date row the Holidays page shares
// (`holiday-date-row.tsx`), which saves a date once for the whole app and
// runs the scheduler again so every reminder moves for it.
//
// Its address is `app/holiday-dates.tsx`, a stand-in that hands off to this
// file, because the app keeps its screens' addresses in `app/`.

import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../../constants/Themes';
import { Theme } from '../../../constants/theme-colors';
import { Popup } from '../../../components/Popup';
import { RemindersUnread, useSavedRemindersOnce } from '../../../components/SavedReminders';
import type { ReminderItem } from '../../reminder-types';
import HolidayDateRow, { TypedDatesUnread, useEnteredHolidayDates } from './holiday-date-row';
import { enteredHolidayDates, type Holiday } from './holiday-lists';
import { newYearNoticeHolidays } from './new-year';

export default function HolidayDatesScreen() {
    const router = useRouter();
    const theme = useTheme();
    const styles = makeStyles(theme);
    const year = new Date().getFullYear();

    // Not known while the typed dates cannot be read.
    const [holidays, setHolidays] = useState<Holiday[] | null>([]);
    const [typingId, setTypingId] = useState<string | null>(null);
    const typed = useEnteredHolidayDates();

    const reading = useSavedRemindersOnce(useCallback((items: ReminderItem[]) => {
        const read = enteredHolidayDates();
        setHolidays(!read.knownBit ? null : newYearNoticeHolidays({
            items,
            year: new Date().getFullYear(),
            enteredList: read.dates,
        }));
    }, []));
    const datesUnread = !typed.knownBit || holidays === null;

    return (
        <Popup
            title={`Holiday Dates for ${year}`}
            heightLimit="90%"
            quiet="Done"
            onQuiet={() => router.back()}
        >
                <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
                    {reading === 'unread' ? <RemindersUnread /> : datesUnread ? <TypedDatesUnread /> : (
                        <Text style={styles.hint}>
                            Tap the question marks to pick each date. A date is used by every reminder with that holiday ticked.
                        </Text>
                    )}
                    {reading === 'read' && !datesUnread && holidays.length === 0 && (
                        <Text style={styles.hint}>Every ticked holiday has its date.</Text>
                    )}
                    {!datesUnread && holidays.map((holiday, index) => (
                        <View key={holiday.holidayIdText} style={index > 0 ? styles.rowBorder : undefined}>
                            <HolidayDateRow
                                holiday={holiday}
                                year={year}
                                leading={<Text style={styles.rowName}>{holiday.nameText}</Text>}
                                typing={typingId === holiday.holidayIdText}
                                onTypingChange={(open) => setTypingId(open ? holiday.holidayIdText : null)}
                            />
                        </View>
                    ))}
                </ScrollView>
        </Popup>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        scroll: { flexGrow: 0 },
        hint: { fontSize: 15, color: t.bodyText, lineHeight: 21, marginBottom: 8 },
        rowBorder: { borderTopWidth: 0.5, borderTopColor: t.cardBorder },
        rowName: { flex: 1, fontSize: 16, color: t.cardTitle },
    });
