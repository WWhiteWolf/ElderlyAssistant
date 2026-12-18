import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import {
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Cover } from '../components/Cover';
import DateTimeControl from '../components/DateTimeControl';
import { HeaderButton, PageFrame } from '../components/PageFrame';
import { RemindersUnread, useSavedRemindersOnce } from '../components/SavedReminders';
import ScreenOptionsSheet from '../components/ScreenOptionsSheet';
import { useTheme } from '../constants/Themes';
import { APP_NAME } from '../constants/page-names';
import { Theme } from '../constants/theme-colors';
import { addingAndChangingWaits } from '../modules/apple-purchase';
import { exportBackup } from '../modules/backup-export';
import { DAY_NAMES, civilDayOf, dayThatExists, noonOn, savedDayOf, timeOfDayOf, type TimeOfDay } from '../constants/dates';
import { saveReminderItem } from '../modules/reminder-items';
import { quarterlyStepDaysOf, QUARTERLY_STEP_CHIPS, type QuarterlyStepCode } from '../scheduler/inputshape';
import type { LeadReminder, ReminderItem, ReminderKind } from '../modules/reminder-types';
import { assembleFormItem } from '../modules/assemble-form-item';
import { birthYearOf } from '../modules/birth-year';
import { ownPageOf, pageOfKind } from '../modules/own-page';
import {
    dateLabelTextOf,
    keepsBirthYearOf,
    quarterlyStepOfItem,
    timeWriteCodeOf,
} from '../scheduler/translators/translate';
import { chosenOptionLinesFor, optionValuesOfSaved, sheetCasesOfReminder } from '../modules/chosen-options';
import {
    clearDayPickers,
    dayPickedByOption,
    emptyOptionValues,
    saveStopOf,
    type OptionValues,
} from '../modules/options/all-options';

type ReminderPreset = {
    label: string;
    kind: 'offset' | 'clock';
    amount?: number;
    unit?: 'minutes' | 'hours' | 'days';
    daysBefore?: number;
    timeOfDay?: 'morning' | 'midday' | 'evening';
};

function civilDate(year: number, month: number, day: number, hour: number, minute: number): Date {
    return new Date(year, month, dayThatExists(year, month, day), hour, minute, 0, 0);
}

/** Where the time picker opens when no time has been saved: 12 noon. */
const PICKER_HOUR = 12;
const PICKER_TIME: TimeOfDay = { hour: PICKER_HOUR, minute: 0 };

function noonToday(): Date {
    return new Date(new Date().setHours(PICKER_HOUR, 0, 0, 0));
}

const BEFORE_PRESETS: ReminderPreset[] = [
    { label: '30 min.', kind: 'offset', amount: 30, unit: 'minutes' },
    { label: '1 hour', kind: 'offset', amount: 1, unit: 'hours' },
    { label: '2 hours', kind: 'offset', amount: 2, unit: 'hours' },
    { label: 'Morning of', kind: 'clock', daysBefore: 0, timeOfDay: 'morning' },
    { label: 'Day Before', kind: 'clock', daysBefore: 1, timeOfDay: 'midday' },
    { label: 'Night Before', kind: 'clock', daysBefore: 1, timeOfDay: 'evening' },
    { label: '2 Days Before', kind: 'clock', daysBefore: 2, timeOfDay: 'midday' },
    { label: 'Week', kind: 'clock', daysBefore: 7, timeOfDay: 'evening' },
    { label: 'Month', kind: 'clock', daysBefore: 30, timeOfDay: 'evening' },
];

const KINDS: ReminderKind[] = ['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'appointments', 'birthdays', 'bucketlist'];

function asParam(value: string | string[] | undefined): string | undefined {
    if (Array.isArray(value)) return value[0];
    return value;
}

function kindFrom(kind?: string, returnTo?: string): ReminderKind {
    if (kind && KINDS.includes(kind as ReminderKind)) return kind as ReminderKind;
    if (returnTo && KINDS.includes(returnTo as ReminderKind)) return returnTo as ReminderKind;
    return 'daily';
}

function pathFor(
    returnTo: string | undefined,
    calendar?: {
        viewYear?: string;
        viewMonth?: string;
        dayYear?: string;
        dayMonth?: string;
        dayDate?: string;
    },
): Href {
    if (returnTo === 'calendar') {
        const params: Record<string, string> = {};
        if (calendar?.viewYear != null && calendar.viewYear !== '') params.viewYear = calendar.viewYear;
        if (calendar?.viewMonth != null && calendar.viewMonth !== '') params.viewMonth = calendar.viewMonth;
        if (calendar?.dayYear != null && calendar.dayYear !== '') params.dayYear = calendar.dayYear;
        if (calendar?.dayMonth != null && calendar.dayMonth !== '') params.dayMonth = calendar.dayMonth;
        if (calendar?.dayDate != null && calendar.dayDate !== '') params.dayDate = calendar.dayDate;
        return { pathname: '/calendar', params } as unknown as Href;
    }
    return pageOfKind(kindFrom(returnTo));
}

export default function ItemEditScreen() {
    const router = useRouter();
    const theme = useTheme();
    const styles = makeStyles(theme);
    const { id, kind, returnTo, viaHelper, viewYear, viewMonth, dayYear, dayMonth, dayDate } = useLocalSearchParams<{
        id?: string | string[];
        kind?: string | string[];
        returnTo?: string | string[];
        viaHelper?: string | string[];
        viewYear?: string | string[];
        viewMonth?: string | string[];
        dayYear?: string | string[];
        dayMonth?: string | string[];
        dayDate?: string | string[];
    }>();
    const editingId = asParam(id) || null;
    const isNew = editingId === null;
    const page = asParam(returnTo) || 'daily';
    const fromHelper = asParam(viaHelper) === '1';
    const startKind = kindFrom(asParam(kind), page);

    useFocusEffect(useCallback(() => {
        let alive = true;
        void addingAndChangingWaits().then((waits) => {
            if (waits && alive) router.back();
        });
        return () => { alive = false; };
    }, [router]));
    const calendarReturn = page === 'calendar' ? {
        viewYear: asParam(viewYear),
        viewMonth: asParam(viewMonth),
        dayYear: asParam(dayYear),
        dayMonth: asParam(dayMonth),
        dayDate: asParam(dayDate),
    } : undefined;

    const [editKind, setEditKind] = useState<ReminderKind>(startKind);
    const [quarterlyStep, setQuarterlyStep] = useState<QuarterlyStepCode>('none');
    const [tempName, setTempName] = useState('');
    const [pendingDay, setPendingDay] = useState(() => new Date().getDay());
    // A new reminder of a kind that always has a time opens with it set. The
    // table says which those are.
    const [pendingTime, setPendingTime] = useState<TimeOfDay | null>(() =>
        isNew && timeWriteCodeOf(startKind) === 'alwaysPendingTime' ? PICKER_TIME : null);
    const [pendingDate, setPendingDate] = useState<Date>(noonToday);
    const [timeSet, setTimeSet] = useState(isNew && timeWriteCodeOf(startKind) === 'alwaysPendingDate');
    const [timeVia24h, setTimeVia24h] = useState(false);
    const [openDaily12h, setOpenDaily12h] = useState(false);
    const [typedDateValid, setTypedDateValid] = useState(true);
    const [reminders, setReminders] = useState<LeadReminder[]>([]);
    const [existing, setExisting] = useState<ReminderItem | null>(null);
    const writtenIdRef = useRef<string | null>(editingId);
    if (editingId) writtenIdRef.current = editingId;
    const [showOptions, setShowOptions] = useState(false);
    const [optionsStartId, setOptionsStartId] = useState<string | null>(null);
    // The one value store: each option's value, under its name (Options
    // made plug-in).
    const [optionValues, setOptionValues] = useState<OptionValues>(emptyOptionValues);
    const [note, setNote] = useState('');
    const [showSaveCheck, setShowSaveCheck] = useState(false);
    const optionValuesRef = useRef(optionValues);
    optionValuesRef.current = optionValues;
    const noteRef = useRef(note);
    noteRef.current = note;
    const offsetChipsAsleep = timeWriteCodeOf(editKind) === 'ifTimeSet' && !timeSet;

    const goBack = () => {
        if (fromHelper) {
            router.back();
            return;
        }
        if (router.canDismiss()) router.dismissAll();
        router.replace(pathFor(page, calendarReturn));
    };

    const afterSave = () => {
        if (router.canDismiss()) router.dismissAll();
        if (fromHelper) {
            const id = writtenIdRef.current;
            router.replace(id ? ownPageOf(editKind, id) : pageOfKind(editKind));
            return;
        }
        router.replace(pathFor(page, calendarReturn));
    };

    const askToBackUp = () => {
        Alert.alert(
            `Back Up ${APP_NAME}?`,
            `Your new item is saved. Would you like to back up ${APP_NAME} now?`,
            [
                { text: 'Not Now', style: 'cancel', onPress: afterSave },
                {
                    text: 'Back Up Now',
                    onPress: () => {
                        void exportBackup().finally(afterSave);
                    },
                },
            ],
            { cancelable: false },
        );
    };

    // Edit fills the form from the saved reminder, once. New has nothing to read.
    const fillForm = useCallback((items: ReminderItem[]) => {
        const found = items.find((one) => one.id === editingId);
        if (!found) return;
        setExisting(found);
        setEditKind(found.kind);
        setTempName(found.label);
        setQuarterlyStep(quarterlyStepOfItem(found));
        setOptionValues(optionValuesOfSaved(found));
        if (typeof found.day === 'number' && found.kind === 'weekly') setPendingDay(found.day);
        const savedTime = timeOfDayOf(found);
        if (savedTime !== null) {
            setPendingTime(savedTime);
            setTimeSet(true);
            if (found.kind !== 'weekly' && found.kind !== 'daily' && found.kind !== 'bucketlist') {
                const today = new Date();
                const year =
                    keepsBirthYearOf(found.kind)
                        ? (birthYearOf(found, today.getFullYear())
                            ?? (typeof found.year === 'number' ? found.year : today.getFullYear()))
                        : typeof found.year === 'number' ? found.year : today.getFullYear();
                setPendingDate(civilDate(
                    year,
                    typeof found.month === 'number' ? found.month : today.getMonth(),
                    typeof found.day === 'number' ? found.day : today.getDate(),
                    PICKER_HOUR,
                    0,
                ));
            }
        } else if (
            found.kind === 'monthly' || found.kind === 'quarterly' || found.kind === 'yearly' || found.kind === 'appointments' || found.kind === 'birthdays'
        ) {
            const saved = savedDayOf(found);
            if (saved !== null) {
                const year =
                    keepsBirthYearOf(found.kind)
                        ? (birthYearOf(found, new Date().getFullYear()) ?? saved.year)
                        : saved.year;
                setPendingDate(civilDate(year, saved.month, saved.day, PICKER_HOUR, 0));
            }
        }
        if (found.kind === 'appointments' || found.kind === 'birthdays') {
            setReminders(found.reminders ?? []);
        }
        if (found.kind === 'bucketlist' || found.kind === 'daily' || found.kind === 'weekly') {
            setTimeSet(savedTime !== null);
        }
        setNote(found.notes ?? '');
    }, [editingId]);
    const reading = useSavedRemindersOnce(isNew ? null : fillForm);

    const presets = BEFORE_PRESETS;

    const isPresetSelected = (p: ReminderPreset): boolean => {
        if (p.kind === 'clock') {
            return reminders.some((r) => r.kind === 'clock' && r.daysBefore === p.daysBefore && r.timeOfDay === p.timeOfDay);
        }
        return reminders.some((r) => r.kind !== 'clock' && r.amount === p.amount && r.unit === p.unit);
    };

    const togglePreset = (p: ReminderPreset) => {
        if (isPresetSelected(p)) {
            setReminders(reminders.filter((r) => {
                if (p.kind === 'clock') return !(r.kind === 'clock' && r.daysBefore === p.daysBefore && r.timeOfDay === p.timeOfDay);
                return !(r.kind !== 'clock' && r.amount === p.amount && r.unit === p.unit);
            }));
            return;
        }
        if (p.kind === 'clock') {
            setReminders([...reminders, {
                id: Date.now().toString(),
                amount: 0,
                unit: 'days',
                kind: 'clock',
                daysBefore: p.daysBefore,
                timeOfDay: p.timeOfDay,
            }]);
            return;
        }
        setReminders([...reminders, {
            id: Date.now().toString(),
            amount: p.amount ?? 0,
            unit: p.unit ?? 'minutes',
            kind: 'offset',
        }]);
    };

    // The reminder as Save writes it from the form as it stands. Save writes
    // it; the Options sheet, the quick list and the AM or PM check ask it, so
    // each answers for what Save keeps.
    const formItem = (itemId: string, values: OptionValues, noteText: string): ReminderItem =>
        assembleFormItem({
            existing,
            id: itemId,
            name: tempName.trim(),
            editKind,
            pendingDay,
            pendingTime,
            pendingDate,
            timeSet,
            reminders,
            quarterlyStep,
            optionValues: values,
            note: noteText,
        });

    const persist = async (leave: boolean) => {
        if (await addingAndChangingWaits()) return;
        const id = editingId ?? writtenIdRef.current ?? Date.now().toString();
        writtenIdRef.current = id;
        const next = formItem(id, optionValuesRef.current, noteRef.current);

        const saved = await saveReminderItem(next);
        // Not saved, and said: the form stays as it is.
        if (!saved) return;
        setExisting(next);
        if (leave) {
            if (editingId) afterSave();
            else askToBackUp();
        }
    };

    const formNow = formItem(editingId ?? writtenIdRef.current ?? '', optionValues, note);
    // The AM or PM check is asked when Save writes a time.
    const checkAmPm = timeOfDayOf(formNow) !== null && !timeVia24h;
    // The sheet holds the options this reminder is offered; Save asks none of
    // them, and an unanswered one reads as Fixed or Drop it (Options build
    // sheet, Step 4). "If it is missed" is asked only of a reminder with a
    // time (#160-new). The quick list comes from the same place as Scheduled
    // Reminders' details (Step 5).
    const { offeredIds, cases: sheetCases } = sheetCasesOfReminder(formNow);
    const chosenLines = chosenOptionLinesFor(formNow, optionValues);

    // The one pop-up at Save is the AM or PM check.
    const finishSave = () => {
        if (checkAmPm) {
            setShowSaveCheck(true);
            return;
        }
        void persist(true);
    };

    const save = () => {
        // The keyboard goes away first, so it cannot sit over the pop-up with
        // its box hidden behind it (Patrick, 171-new).
        Keyboard.dismiss();
        if (!tempName.trim()) {
            Alert.alert('Missing Name', 'Please enter a name.');
            return;
        }
        const dateKinds: ReminderKind[] = ['monthly', 'quarterly', 'yearly', 'appointments', 'birthdays'];
        if (dateKinds.includes(editKind) && !typedDateValid) {
            Alert.alert('Check Date', 'The typed date is not a real one. Fix the box outlined in red, then save.');
            return;
        }
        // A birthdate still to come is not saved (finding 72).
        if (keepsBirthYearOf(editKind)) {
            const today = civilDayOf(Date.now());
            if (noonOn(pendingDate.getFullYear(), pendingDate.getMonth(), pendingDate.getDate())
                > noonOn(today.year, today.month, today.day)) {
                Alert.alert('Check Birthdate', 'This birthdate has not happened yet. Please check the date and the year.');
                return;
            }
        }
        // An option can stop Save until it is put right; its button opens
        // that option's page.
        const stopping = saveStopOf(optionValues, offeredIds, { year: new Date().getFullYear() });
        if (stopping) {
            Alert.alert(
                stopping.stop.title,
                stopping.stop.message,
                [
                    { text: 'Go Back', style: 'cancel' },
                    {
                        text: stopping.stop.fixLabel,
                        onPress: () => {
                            setOptionsStartId(stopping.id);
                            setShowOptions(true);
                        },
                    },
                ],
            );
            return;
        }
        finishSave();
    };

    const header = (headerRight: ReactNode) => (
        <View style={styles.header}>
            <HeaderButton onPress={goBack}>
                <Text style={styles.headerBtnText}>Back</Text>
            </HeaderButton>
            <Text style={styles.title}>{isNew ? 'New' : 'Edit'}</Text>
            {headerRight}
        </View>
    );

    // There is no form to fill in, or to save, without the reminder it is for.
    if (!isNew && existing === null) {
        return (
            <View style={styles.container}>
                <PageFrame headerColor={theme.header} header={header(<HeaderButton />)}>
                    <ScrollView style={styles.formScroll} contentContainerStyle={styles.form}>
                        {reading === 'unread' && <RemindersUnread />}
                        {reading === 'read' && (
                            <Text style={styles.gone}>This reminder is no longer on this phone.</Text>
                        )}
                    </ScrollView>
                </PageFrame>
            </View>
        );
    }

    const namePlaceholder =
        editKind === 'daily' ? 'e.g. Breakfast, Morning Medication'
        : editKind === 'weekly' ? 'e.g. Trash, Laundry'
        : editKind === 'birthdays' ? 'e.g. someone’s name'
        : 'What needs to be done?';

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={header(sheetCases.length > 0 ? (
                    <HeaderButton
                        onPress={() => {
                            setOptionsStartId(null);
                            setShowOptions(true);
                        }}
                    >
                        <Text style={styles.headerBtnText} numberOfLines={1} adjustsFontSizeToFit>Options</Text>
                    </HeaderButton>
                ) : (
                    <HeaderButton />
                ))}
            >
            <View style={styles.formBody}>
                <View style={styles.modalBtns}>
                    <TouchableOpacity style={styles.cancelBtn} onPress={goBack}>
                        <Text style={styles.cancelBtnText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.confirmBtn} onPress={save}>
                        <Text style={styles.confirmBtnText}>Save</Text>
                    </TouchableOpacity>
                </View>
            <ScrollView style={styles.formScroll} contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
                <Text style={styles.inputLabel}>Name</Text>
                <TextInput
                    style={[styles.input, editKind === 'daily' && styles.dailyNameInput]}
                    value={tempName}
                    onChangeText={setTempName}
                    placeholder={namePlaceholder}
                    placeholderTextColor={theme.mutedText}
                    autoFocus={!editingId}
                />

                {editKind === 'weekly' && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                        {DAY_NAMES.map((d, i) => (
                            <TouchableOpacity
                                key={d}
                                style={[styles.recurBtn, pendingDay === i && styles.recurBtnActive]}
                                onPress={() => setPendingDay(i)}
                            >
                                <Text style={[styles.recurBtnText, pendingDay === i && styles.recurBtnTextActive]}>{d}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {editKind === 'daily' && pendingTime === null && !openDaily12h && (
                    <View style={styles.dailyTimeSection}>
                    <TouchableOpacity
                        style={styles.recurBtn}
                        onPress={() => {
                            setTimeVia24h(false);
                            setOpenDaily12h(true);
                        }}
                    >
                        <Text style={styles.recurBtnText}>Set time</Text>
                    </TouchableOpacity>
                    </View>
                )}

                {editKind === 'weekly' && (
                    <DateTimeControl
                        mode="time"
                        time={pendingTime ?? PICKER_TIME}
                        onTimeChange={(t, via) => {
                            setPendingTime(t);
                            setTimeVia24h(via === '24h');
                        }}
                        timeLabel="Time"
                    />
                )}

                {editKind === 'daily' && (pendingTime !== null || openDaily12h) && (
                    <View style={styles.dailyTimeSection}>
                    <DateTimeControl
                        mode="time"
                        time={pendingTime ?? PICKER_TIME}
                        onTimeChange={(t, via) => {
                            setPendingTime(t);
                            setTimeVia24h(via === '24h');
                        }}
                        timeLabel="Time"
                        optionalTime
                        timeSet={pendingTime !== null}
                        startWith12h={openDaily12h}
                        onClearTime={() => {
                            setPendingTime(null);
                            setTimeVia24h(false);
                            setOpenDaily12h(false);
                        }}
                    />
                    </View>
                )}

                {(editKind === 'monthly' || editKind === 'quarterly' || editKind === 'yearly') && (
                    <DateTimeControl
                        mode={dayPickedByOption(optionValues) ? 'time' : 'datetime'}
                        value={pendingDate}
                        onChange={(d) => {
                            const dateMoved =
                                d.getFullYear() !== pendingDate.getFullYear()
                                || d.getMonth() !== pendingDate.getMonth()
                                || d.getDate() !== pendingDate.getDate();
                            setPendingDate(d);
                            if (dateMoved) {
                                setOptionValues(clearDayPickers(optionValues));
                            }
                        }}
                        time={pendingTime ?? PICKER_TIME}
                        onTimeChange={(t, via) => {
                            setPendingTime(t);
                            setTimeVia24h(via === '24h');
                        }}
                        dateLabel="First Due Date"
                        timeLabel="Time"
                        onValidityChange={setTypedDateValid}
                    />
                )}

                {editKind === 'quarterly' && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                        {QUARTERLY_STEP_CHIPS.map((step) => (
                            <TouchableOpacity
                                key={step}
                                style={[styles.recurBtn, quarterlyStep === step && styles.recurBtnActive]}
                                onPress={() => {
                                    setQuarterlyStep(quarterlyStep === step ? 'none' : step);
                                }}
                            >
                                <Text style={[styles.recurBtnText, quarterlyStep === step && styles.recurBtnTextActive]}>
                                    {quarterlyStepDaysOf(step)} days
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {(editKind === 'appointments' || editKind === 'birthdays') && (
                    <>
                        <DateTimeControl
                            mode="datetime"
                            value={pendingDate}
                            onChange={setPendingDate}
                            time={pendingTime ?? PICKER_TIME}
                            onTimeChange={(t, via) => {
                                setPendingTime(t);
                                setTimeVia24h(via === '24h');
                                setTimeSet(true);
                            }}
                            onValidityChange={setTypedDateValid}
                            dateLabel={dateLabelTextOf(editKind)}
                            timeLabel="Time"
                            yearOfBirth={keepsBirthYearOf(editKind)}
                            optionalTime={editKind !== 'appointments'}
                            timeSet={editKind === 'appointments' ? true : timeSet}
                            onClearTime={() => {
                                setTimeSet(false);
                                setTimeVia24h(false);
                                setReminders((list) => list.filter((one) => one.kind === 'clock'));
                            }}
                        />
                        <Text style={styles.inputLabel}>Reminders before</Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                            {presets.map((p) => {
                                const asleep = offsetChipsAsleep && p.kind === 'offset';
                                return (
                                <TouchableOpacity
                                    key={p.label}
                                    disabled={asleep}
                                    style={[styles.recurBtn, isPresetSelected(p) && styles.recurBtnActive, asleep && styles.chipAsleep]}
                                    onPress={() => togglePreset(p)}
                                >
                                    <Text style={[styles.recurBtnText, isPresetSelected(p) && styles.recurBtnTextActive]}>{p.label}</Text>
                                </TouchableOpacity>
                                );
                            })}
                        </View>
                    </>
                )}

                <Text style={[styles.inputLabel, editKind === 'daily' && styles.dailyNoteLabel]}>Note:</Text>
                <TextInput
                    style={styles.input}
                    value={note}
                    onChangeText={setNote}
                    placeholder="A word or two besides the name"
                    placeholderTextColor={theme.mutedText}
                    multiline
                />

                {editingId && chosenLines.length > 0 && (
                    <>
                        <Text style={styles.inputLabel}>Options</Text>
                        <View style={[styles.optionCard, styles.optionRow]}>
                            <View style={styles.optionLines}>
                                {chosenLines.map((line) => (
                                    <Text key={line} style={styles.optionName}>{line}</Text>
                                ))}
                            </View>
                            <TouchableOpacity
                                style={styles.optionEditBtn}
                                onPress={() => {
                                    setOptionsStartId(null);
                                    setShowOptions(true);
                                }}
                            >
                                <Text style={styles.optionEditText}>Edit</Text>
                            </TouchableOpacity>
                        </View>
                    </>
                )}
            </ScrollView>
            </View>
            </PageFrame>
            <ScreenOptionsSheet
                visible={showOptions}
                cases={sheetCases}
                kind={editKind}
                values={optionValues}
                onValuesChange={setOptionValues}
                startId={optionsStartId}
                onClose={() => setShowOptions(false)}
            />
            <Cover visible={showSaveCheck}>
                <View style={styles.modalOverlay}>
                    <View style={styles.checkModal}>
                        <Text style={styles.checkTitle}>Before Saving</Text>
                        {checkAmPm && (
                            <Text style={styles.checkText}>
                                Make sure the morning or evening setting is the one you mean.
                            </Text>
                        )}
                        <View style={styles.checkBtns}>
                            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowSaveCheck(false)}>
                                <Text style={styles.cancelBtnText}>Go Back</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.confirmBtn}
                                onPress={() => {
                                    setShowSaveCheck(false);
                                    void persist(true);
                                }}
                            >
                                <Text style={styles.confirmBtnText}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Cover>
        </KeyboardAvoidingView>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        header: {
            paddingTop: 20,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            paddingBottom: 8,
        },
        title: {
            fontSize: 24,
            fontWeight: '500',
            color: t.titleText,
            fontStyle: 'italic',
            fontFamily: 'Georgia',
            flex: 1,
            textAlign: 'center',
        },
        headerBtnText: { color: t.headerButton, fontSize: 13, fontWeight: '600' },
        formBody: { flex: 1 },
        formScroll: { flex: 1 },
        form: { paddingHorizontal: 16, paddingBottom: 40 },
        gone: { color: t.bodyText, fontSize: 16, marginTop: 28, textAlign: 'center' },
        inputLabel: { fontSize: 14, color: t.mutedText, marginBottom: 4, marginTop: 8 },
        input: {
            borderWidth: 0.5,
            borderColor: t.cardBorder,
            borderRadius: 8,
            padding: 10,
            fontSize: 16,
            backgroundColor: t.pageBackground,
            color: t.bodyText,
            marginBottom: 4,
        },
        dailyNameInput: { marginBottom: 12 },
        dailyTimeSection: { paddingVertical: 36, marginVertical: 8 },
        dailyNoteLabel: { marginTop: 28 },
        recurBtn: {
            paddingVertical: 6,
            paddingHorizontal: 12,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: t.cardBorder,
            backgroundColor: t.chip,
        },
        recurBtnActive: { backgroundColor: t.buttonPrimary, borderColor: t.buttonPrimary },
        recurBtnText: { fontSize: 13, color: t.cardTitle },
        recurBtnTextActive: { color: t.buttonPrimaryText },
        chipAsleep: { opacity: 0.4 },
        modalOverlay: {
            flex: 1,
            backgroundColor: t.popupShade,
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
        },
        checkModal: {
            backgroundColor: t.card,
            borderRadius: 12,
            padding: 16,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
            width: '100%',
        },
        checkTitle: { fontSize: 18, fontWeight: '600', color: t.cardTitle, marginBottom: 10 },
        checkText: { fontSize: 15, color: t.bodyText, marginBottom: 8 },
        checkBtns: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
        modalBtns: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 8,
            backgroundColor: t.pageBackground,
        },
        cancelBtn: {
            backgroundColor: t.buttonNeutral,
            borderWidth: 1,
            borderColor: t.buttonNeutralBorder,
            padding: 12,
            borderRadius: 8,
            flex: 1,
            alignItems: 'center',
            marginRight: 8,
        },
        cancelBtnText: { color: t.buttonNeutralText, fontWeight: '600' },
        confirmBtn: {
            backgroundColor: t.buttonPrimary,
            borderWidth: 1,
            borderColor: t.buttonPrimary,
            padding: 12,
            borderRadius: 8,
            flex: 1,
            alignItems: 'center',
        },
        confirmBtnText: { color: t.buttonPrimaryText, fontWeight: '600' },
        optionCard: {
            backgroundColor: t.card,
            borderRadius: 12,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
            marginBottom: 8,
        },
        optionRow: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 10,
            paddingHorizontal: 12,
            gap: 8,
        },
        optionLines: { flex: 1, gap: 4 },
        optionName: { fontSize: 15, color: t.cardTitle },
        optionEditBtn: {
            borderWidth: 1,
            borderColor: t.link,
            borderRadius: 8,
            paddingVertical: 6,
            paddingHorizontal: 14,
        },
        optionEditText: { color: t.link, fontSize: 15, fontWeight: '600' },
    });
