import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Cover } from '../components/Cover';
import DateTimeControl from '../components/DateTimeControl';
import { HeaderButton, PageFrame } from '../components/PageFrame';
import ScreenOptionsSheet from '../components/ScreenOptionsSheet';
import { Theme, useTheme } from '../constants/Themes';
import { addingAndChangingWaits } from '../modules/apple-purchase';
import { exportBackup } from '../modules/backup-export';
import {
    DAY_NAMES,
    applyReminderChange,
    exclusiveGroupBitsOf,
    loadReminderItems,
    quarterlyStepCodeOf,
    quarterlyStepDaysOf,
    QUARTERLY_STEP_CHIPS,
    type LeadReminder,
    type ReminderItem,
    type ReminderKind,
    type QuarterlyStepCode,
} from '../modules/reminder-items';
import { assembleFormItem } from '../modules/assemble-form-item';
import { birthYearOf } from '../modules/birth-year';
import {
    allowedOptionCaseCodesOf,
    dateLabelTextOf,
    keepsBirthYearOf,
    timeWriteCodeOf,
} from '../scheduler/translators/translate';
import type { WeeklyTimingCode, WhenMissedCode } from '../scheduler/inputshape';
import { chosenOptionLinesFor, sheetCasesOfReminder } from '../modules/chosen-options';
import {
    whenMissedAnswersOf,
    emptyOptionSettings,
    optionsFromItem,
    weekdayPatternComplete,
    withExclusiveGroup,
    clearExclusiveGroupFields,
    keepOptionSettingsForCodes,
    tickedHolidayIds,
    type OptionSettings,
} from '../modules/option-cases';
import { enteredHolidayDates, tickedHolidaysWithoutDate } from '../scheduler/holidays';

type ReminderPreset = {
    label: string;
    kind: 'offset' | 'clock';
    amount?: number;
    unit?: 'minutes' | 'hours' | 'days';
    daysBefore?: number;
    timeOfDay?: 'morning' | 'midday' | 'evening';
};

function civilDate(year: number, month: number, day: number, hour: number, minute: number): Date {
    const last = new Date(year, month + 1, 0).getDate();
    return new Date(year, month, Math.min(day, last), hour, minute, 0, 0);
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

function formHasTimeSet(
    editKind: ReminderKind,
    pendingTime: Date | null,
    timeSet: boolean,
): boolean {
    if (editKind === 'bucketlist') return false;
    if (editKind === 'daily') return pendingTime !== null;
    if (editKind === 'weekly') return true;
    if (editKind === 'appointments') return true;
    if (editKind === 'birthdays') return timeSet;
    if (editKind === 'monthly' || editKind === 'quarterly' || editKind === 'yearly') return true;
    return false;
}

function applyTimeVia(
    timeVia: '12h' | '24h' | undefined,
    setTimeVia24h: (via24: boolean) => void,
) {
    if (timeVia === '24h') setTimeVia24h(true);
    else if (timeVia === '12h') setTimeVia24h(false);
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
    switch (returnTo) {
        case 'weekly': return '/weekly' as Href;
        case 'monthly': return '/monthly' as Href;
        case 'quarterly': return '/quarterly' as Href;
        case 'yearly': return '/yearly' as Href;
        case 'appointments': return '/appointments' as Href;
        case 'birthdays': return '/birthdays' as Href;
        case 'bucketlist': return '/bucketlist' as Href;
        default: return '/daily' as Href;
    }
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

    const [loaded, setLoaded] = useState(false);
    const [editKind, setEditKind] = useState<ReminderKind>(startKind);
    const [intervalMonths, setIntervalMonths] = useState(3);
    const [quarterlyStep, setQuarterlyStep] = useState<QuarterlyStepCode>('none');
    const [tempName, setTempName] = useState('');
    const [pendingDay, setPendingDay] = useState(() => new Date().getDay());
    const [pendingTime, setPendingTime] = useState<Date | null>(null);
    const [pendingTimeValid, setPendingTimeValid] = useState(true);
    const [pendingDate, setPendingDate] = useState<Date>(() => new Date(new Date().setHours(12, 0, 0, 0)));
    const [timeSet, setTimeSet] = useState(false);
    const [timeVia24h, setTimeVia24h] = useState(false);
    const [openDaily12h, setOpenDaily12h] = useState(false);
    const [dateTimeValid, setDateTimeValid] = useState(true);
    const [reminders, setReminders] = useState<LeadReminder[]>([]);
    const [existing, setExisting] = useState<ReminderItem | null>(null);
    const writtenIdRef = useRef<string | null>(editingId);
    if (editingId) writtenIdRef.current = editingId;
    const [showOptions, setShowOptions] = useState(false);
    const [optionsStartId, setOptionsStartId] = useState<string | null>(null);
    const [optionSettings, setOptionSettings] = useState<OptionSettings>(emptyOptionSettings);
    const [note, setNote] = useState('');
    // The two questions, set in Options (Step 4). Unanswered reads as Fixed or Drop it.
    const [whenMissed, setWhenMissed] = useState<WhenMissedCode | undefined>(undefined);
    const [weeklyTiming, setWeeklyTiming] = useState<WeeklyTimingCode | undefined>(undefined);
    const [showSaveCheck, setShowSaveCheck] = useState(false);
    const optionSettingsRef = useRef(optionSettings);
    optionSettingsRef.current = optionSettings;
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
            const dest = pathFor(editKind);
            const id = writtenIdRef.current;
            if (id && typeof dest === 'string') {
                router.replace({ pathname: dest, params: { highlight: id } } as Href);
                return;
            }
            router.replace(dest);
            return;
        }
        router.replace(pathFor(page, calendarReturn));
    };

    const askToBackUp = () => {
        Alert.alert(
            'Back Up Daily Reminders?',
            'Your new item is saved. Would you like to back up Daily Reminders now?',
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

    useEffect(() => {
        let cancelled = false;
        const setup = async () => {
            const list = await loadReminderItems();
            if (cancelled) return;
            if (editingId) {
                const found = list.find((one) => one.id === editingId);
                if (found) {
                    setExisting(found);
                    setEditKind(found.kind);
                    setTempName(found.label);
                    if (typeof found.intervalMonths === 'number') setIntervalMonths(found.intervalMonths);
                    const foundStep = quarterlyStepCodeOf(found.intervalDays);
                    setQuarterlyStep(foundStep);
                    setOptionSettings(keepOptionSettingsForCodes(
                        optionsFromItem(found),
                        allowedOptionCaseCodesOf(found.kind, foundStep),
                    ));
                    if (typeof found.day === 'number' && found.kind === 'weekly') setPendingDay(found.day);
                    if (typeof found.hour === 'number' && typeof found.minute === 'number') {
                        const t = new Date(new Date().setHours(found.hour, found.minute, 0, 0));
                        setPendingTime(t);
                        setTimeSet(true);
                        if (found.kind !== 'weekly' && found.kind !== 'daily' && found.kind !== 'bucketlist') {
                            const year =
                                keepsBirthYearOf(found.kind)
                                    ? (birthYearOf(found, t.getFullYear())
                                        ?? (typeof found.year === 'number' ? found.year : t.getFullYear()))
                                    : typeof found.year === 'number' ? found.year : t.getFullYear();
                            setPendingDate(civilDate(
                                year,
                                typeof found.month === 'number' ? found.month : t.getMonth(),
                                typeof found.day === 'number' ? found.day : t.getDate(),
                                found.hour,
                                found.minute,
                            ));
                        }
                    } else if (
                        found.kind === 'monthly' || found.kind === 'quarterly' || found.kind === 'yearly' || found.kind === 'appointments' || found.kind === 'birthdays'
                    ) {
                        if (typeof found.year === 'number' && typeof found.month === 'number' && typeof found.day === 'number') {
                            const year =
                                keepsBirthYearOf(found.kind)
                                    ? (birthYearOf(found, new Date().getFullYear()) ?? found.year)
                                    : found.year;
                            setPendingDate(civilDate(year, found.month, found.day, 12, 0));
                        }
                    }
                    if (found.kind === 'appointments' || found.kind === 'birthdays') {
                        setReminders(found.reminders ?? []);
                    }
                    if (found.kind === 'bucketlist' || found.kind === 'daily' || found.kind === 'weekly') {
                        setTimeSet(typeof found.hour === 'number');
                    }
                    setNote(found.notes ?? '');
                    setWhenMissed(found.whenMissed);
                    setWeeklyTiming(found.weeklyTiming);
                }
            } else {
                const nextKind = kindFrom(asParam(kind), page);
                setEditKind(nextKind);
                setOptionSettings(emptyOptionSettings());
                setNote('');
                setWhenMissed(undefined);
                setWeeklyTiming(undefined);
                setQuarterlyStep('none');
                if (nextKind === 'monthly' || nextKind === 'quarterly' || nextKind === 'yearly') {
                    const d = new Date();
                    d.setHours(12, 0, 0, 0);
                    setPendingDate(d);
                    setTimeSet(true);
                } else if (nextKind === 'appointments') {
                    // A time is required, so it opens at 12 noon today, as
                    // Monthly does (Patrick, #161-new).
                    const d = new Date();
                    d.setHours(12, 0, 0, 0);
                    setPendingDate(d);
                    setTimeSet(true);
                } else if (nextKind === 'birthdays') {
                    const d = new Date();
                    d.setHours(12, 0, 0, 0);
                    setPendingDate(d);
                    setTimeSet(false);
                } else if (nextKind === 'bucketlist') {
                    setTimeSet(false);
                    setPendingTime(null);
                } else if (nextKind === 'weekly') {
                    setPendingTime(new Date(new Date().setHours(12, 0, 0, 0)));
                    setPendingDay(new Date().getDay());
                } else if (nextKind === 'daily') {
                    setPendingTime(null);
                }
            }
            setLoaded(true);
        };
        setup();
        return () => { cancelled = true; };
    }, [editingId, kind, page]);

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

    const persist = async (leave: boolean) => {
        if (await addingAndChangingWaits()) return;
        const name = tempName.trim();
        const id = editingId ?? writtenIdRef.current ?? Date.now().toString();
        writtenIdRef.current = id;
        const next = assembleFormItem({
            existing,
            id,
            name,
            editKind,
            pendingDay,
            pendingTime,
            pendingDate,
            timeSet,
            reminders,
            intervalMonths,
            quarterlyStep,
            optionSettings: optionSettingsRef.current,
            note: noteRef.current,
            whenMissed,
            weeklyTiming,
        });

        await applyReminderChange((list) =>
            list.some((one) => one.id === id)
                ? list.map((one) => (one.id === id ? next : one))
                : [...list, next]
        );
        setExisting(next);
        if (leave) {
            if (editingId) afterSave();
            else askToBackUp();
        }
    };

    const checkAmPm = formHasTimeSet(editKind, pendingTime, timeSet) && !timeVia24h;
    // The sheet holds the kind's options and the two questions; Save asks
    // neither, and an unanswered one reads as Fixed or Drop it (Options
    // build sheet, Step 4). "If it is missed" is asked only of a reminder
    // with a time (#160-new). The quick list comes from the same place as
    // Scheduled Reminders' details (Step 5).
    const optionParts = { kind: editKind, quarterlyStep, hasTime: pendingTime !== null };
    const { allowedCodes, missedChoices, cases: sheetCases } = sheetCasesOfReminder(optionParts);
    const chosenLines = chosenOptionLinesFor({
        ...optionParts,
        settings: optionSettings,
        weeklyTiming,
        whenMissed,
    });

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
        const timeKinds: ReminderKind[] = ['daily', 'weekly'];
        if (timeKinds.includes(editKind) && !pendingTimeValid) {
            Alert.alert('Check Date & Time', 'The typed date or time is not a real one. Fix the box outlined in red, then save.');
            return;
        }
        const dateKinds: ReminderKind[] = ['monthly', 'quarterly', 'yearly', 'appointments', 'birthdays'];
        if (dateKinds.includes(editKind) && !dateTimeValid) {
            Alert.alert('Check Date & Time', 'The typed date or time is not a real one. Fix the box outlined in red, then save.');
            return;
        }
        // A ticked holiday showing question marks for this year stops Save
        // until its date is picked or it is unticked (Patrick, 182-new).
        const year = new Date().getFullYear();
        const missing = allowedCodes.includes('holidays') && optionSettings.holidayMove
            ? tickedHolidaysWithoutDate(tickedHolidayIds(optionSettings), year, enteredHolidayDates())
            : [];
        if (missing.length > 0) {
            const names = missing.map((one) => one.nameText);
            const one = names.length === 1;
            const listed = one
                ? names[0]
                : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
            Alert.alert(
                'Holiday Date Needed',
                one
                    ? `${listed} has no date for ${year} yet. Pick its date on the Holidays page, or untick it, then save.`
                    : `${listed} have no dates for ${year} yet. Pick their dates on the Holidays page, or untick them, then save.`,
                [
                    { text: 'Go Back', style: 'cancel' },
                    {
                        text: one ? 'Pick the Date' : 'Pick the Dates',
                        onPress: () => {
                            setOptionsStartId('holidays');
                            setShowOptions(true);
                        },
                    },
                ],
            );
            return;
        }
        finishSave();
    };

    if (!loaded) {
        return (
            <View style={styles.container}>
                <SafeAreaView style={{ backgroundColor: theme.header }} edges={['top']} />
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
                header={
                    <View style={styles.header}>
                        <HeaderButton onPress={goBack}>
                            <Text style={styles.headerBtnText}>Back</Text>
                        </HeaderButton>
                        <Text style={styles.title}>{editingId ? 'Edit' : 'New'}</Text>
                        {sheetCases.length > 0 ? (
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
                        )}
                    </View>
                }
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

                {editKind === 'daily' && pendingTime === null && (
                    <View style={styles.dailyTimeSection}>
                    <TouchableOpacity
                        style={styles.recurBtn}
                        onPress={() => {
                            setPendingTime(new Date(new Date().setHours(12, 0, 0, 0)));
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
                        value={pendingTime || new Date(new Date().setHours(12, 0, 0, 0))}
                        onChange={(d, _half, timeVia) => {
                            setPendingTime(d);
                            applyTimeVia(timeVia, setTimeVia24h);
                        }}
                        timeLabel="Time"
                        onValidityChange={setPendingTimeValid}
                    />
                )}

                {editKind === 'daily' && pendingTime !== null && (
                    <View style={styles.dailyTimeSection}>
                    <DateTimeControl
                        mode="time"
                        value={pendingTime || new Date(new Date().setHours(12, 0, 0, 0))}
                        onChange={(d, _half, timeVia) => {
                            setPendingTime(d);
                            applyTimeVia(timeVia, setTimeVia24h);
                        }}
                        timeLabel="Time"
                        onValidityChange={setPendingTimeValid}
                        optionalTime
                        timeSet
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
                        mode={weekdayPatternComplete(optionSettings) ? 'time' : 'datetime'}
                        value={pendingDate}
                        onChange={(d, half, timeVia) => {
                            const dateMoved =
                                d.getFullYear() !== pendingDate.getFullYear()
                                || d.getMonth() !== pendingDate.getMonth()
                                || d.getDate() !== pendingDate.getDate();
                            setPendingDate(d);
                            applyTimeVia(timeVia, setTimeVia24h);
                            if (dateMoved) {
                                setOptionSettings(clearExclusiveGroupFields(optionSettings));
                            }
                        }}
                        dateLabel="First Due Date"
                        timeLabel="Time"
                        onValidityChange={setDateTimeValid}
                    />
                )}

                {editKind === 'quarterly' && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                        {QUARTERLY_STEP_CHIPS.map((step) => (
                            <TouchableOpacity
                                key={step}
                                style={[styles.recurBtn, quarterlyStep === step && styles.recurBtnActive]}
                                onPress={() => {
                                    const nextStep = quarterlyStep === step ? 'none' : step;
                                    setQuarterlyStep(nextStep);
                                    setOptionSettings((current) => keepOptionSettingsForCodes(
                                        current,
                                        allowedOptionCaseCodesOf(editKind, nextStep),
                                    ));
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
                            onChange={(d, half, timeVia) => {
                                setPendingDate(d);
                                applyTimeVia(timeVia, setTimeVia24h);
                                if (half === 'time') setTimeSet(true);
                            }}
                            onValidityChange={setDateTimeValid}
                            dateLabel={dateLabelTextOf(editKind)}
                            timeLabel="Time"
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
                settings={optionSettings}
                answers={{
                    kind: editKind,
                    weeklyTiming,
                    onWeeklyTiming: setWeeklyTiming,
                    whenMissedAnswers: whenMissedAnswersOf(editKind, missedChoices),
                    whenMissed,
                    onWhenMissed: setWhenMissed,
                }}
                onChange={(next) => {
                    setOptionSettings(withExclusiveGroup(
                        optionSettings,
                        next,
                        exclusiveGroupBitsOf(editKind, quarterlyStep),
                    ));
                }}
                startId={optionsStartId}
                onClose={() => setShowOptions(false)}
                onDone={() => setShowOptions(false)}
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
            backgroundColor: 'rgba(0,0,0,0.4)',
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
            borderColor: t.headerButton,
            borderRadius: 8,
            paddingVertical: 6,
            paddingHorizontal: 14,
        },
        optionEditText: { color: t.headerButton, fontSize: 15, fontWeight: '600' },
    });
