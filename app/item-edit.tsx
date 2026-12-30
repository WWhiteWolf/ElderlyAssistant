import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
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
import { useLeavingUnsaved } from '../components/LeavingUnsaved';
import { InputLabel, PopupWords } from '../components/lettering';
import { Card } from '../components/Card';
import { Chip } from '../components/OptionPageParts';
import { HeaderButton, PageFrame, PageHeader } from '../components/PageFrame';
import { Popup } from '../components/Popup';
import { RemindersUnread, useSavedRemindersOnce } from '../components/SavedReminders';
import { warnNameMissing, warnTypedDateNotReal } from '../components/save-messages';
import ScreenOptionsSheet from '../components/ScreenOptionsSheet';
import { appNow } from '../constants/app-clock';
import { useTheme } from '../constants/Themes';
import { APP_NAME } from '../constants/page-names';
import { Theme } from '../constants/theme-colors';
import { addingAndChangingWaits } from '../modules/apple-purchase';
import { exportBackup } from '../modules/backup-export';
import { DAY_NAMES, calendarDaysBetween, dayThatExistsOn, sameCalendarDay, savedDayOf, timeOfDayOf, timeOn, type TimeOfDay } from '../constants/dates';
import { saveReminderItem } from '../modules/reminder-items';
import { quarterlyStepDaysOf, QUARTERLY_STEP_CHIPS, type QuarterlyStepCode } from '../scheduler/inputshape';
import type { LeadReminder, ReminderItem, ReminderKind } from '../modules/reminder-types';
import {
    assembleFormItem,
    formChangedSinceOpened,
    weekdayShownOf,
    type AssembleFormParts,
} from '../modules/assemble-form-item';
import { birthYearOf } from '../modules/birth-year';
import { ownPageOf } from '../modules/own-page';
import { asParam, isYesParam, kindParamOf } from '../modules/page-params';
import {
    dateLabelTextOf,
    dateWriteCodeOf,
    hasQuarterlyStepOf,
    keepsBirthYearOf,
    keepsLeadChipsOf,
    namePlaceholderTextOf,
    quarterlyStepOfItem,
    roomyEditFormOf,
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
    return new Date(timeOn(dayThatExistsOn({ year, month, day }), hour, minute));
}

/** Where the time picker opens when no time has been saved: 12 noon. */
const PICKER_HOUR = 12;
const PICKER_TIME: TimeOfDay = { hour: PICKER_HOUR, minute: 0 };

function noonToday(): Date {
    return new Date(new Date(appNow()).setHours(PICKER_HOUR, 0, 0, 0));
}

/** A new id, for a reminder or an early reminder: the moment it is made, as text. */
function newId(): string {
    return appNow().toString();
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

export default function ItemEditScreen() {
    const router = useRouter();
    const theme = useTheme();
    const styles = makeStyles(theme);
    const { id, kind, viaHelper } = useLocalSearchParams<{
        id?: string | string[];
        kind?: string | string[];
        viaHelper?: string | string[];
    }>();
    const editingId = asParam(id) || null;
    const isNew = editingId === null;
    const fromHelper = isYesParam(viaHelper);
    const startKind = kindParamOf(kind);

    const [editKind, setEditKind] = useState<ReminderKind>(startKind);
    const [quarterlyStep, setQuarterlyStep] = useState<QuarterlyStepCode>('none');
    const [tempName, setTempName] = useState('');
    const [pendingDay, setPendingDay] = useState(() => new Date(appNow()).getDay());
    // A new reminder of a kind that always has a time opens with it set. The
    // table says which those are.
    const [pendingTime, setPendingTime] = useState<TimeOfDay | null>(() =>
        isNew && timeWriteCodeOf(startKind) === 'alwaysPendingTime' ? PICKER_TIME : null);
    const [pendingDate, setPendingDate] = useState<Date>(noonToday);
    // True once the date is set on this visit: Save then writes the day the
    // form shows, where a date left alone keeps the series' own day.
    const [datePicked, setDatePicked] = useState(false);
    const [timeSet, setTimeSet] = useState(isNew && timeWriteCodeOf(startKind) === 'alwaysPendingDate');
    // How the form's time came to be what it is on this visit: left as the
    // page opened it, or set with the 12-hour spinner or the 24-hour box.
    const [timeSetBy, setTimeSetBy] = useState<'untouched' | '12h' | '24h'>('untouched');
    const [openTimeWith12h, setOpenTimeWith12h] = useState(false);
    const [typedDateValid, setTypedDateValid] = useState(true);
    const [reminders, setReminders] = useState<LeadReminder[]>([]);
    const [existing, setExisting] = useState<ReminderItem | null>(null);
    // The id of the reminder this form is for: the one being edited, or a
    // new one's, made once when the page opens, so every Save from this
    // visit writes the same reminder.
    const [idIfNew] = useState(newId);
    const itemId = editingId ?? idIfNew;
    const [showOptions, setShowOptions] = useState(false);
    const [optionsStartId, setOptionsStartId] = useState<string | null>(null);
    // The one value store: each option's value, under its name (Options
    // made plug-in).
    const [optionValues, setOptionValues] = useState<OptionValues>(emptyOptionValues);
    const [note, setNote] = useState('');
    const [showSaveCheck, setShowSaveCheck] = useState(false);

    // The form opens, checks and draws from the same two words the table
    // hands Save, for the date and for the time (finding 105).
    const dateCode = dateWriteCodeOf(editKind);
    const timeCode = timeWriteCodeOf(editKind);
    const roomyForm = roomyEditFormOf(editKind);
    const offsetChipsAsleep = timeCode === 'ifTimeSet' && !timeSet;

    // The one road a picked time takes into the form, whichever control set it.
    const timePicked = (t: TimeOfDay, via: '12h' | '24h') => {
        setPendingTime(t);
        setTimeSetBy(via);
        setTimeSet(true);
    };

    // The page underneath is still there as the person left it, and reads the
    // saved list again when it comes back into view, so Cancel, Back and Save
    // simply go back to it (finding 106). With a change not saved, going back
    // is stopped and asked about first, by `useLeavingUnsaved` below.
    const goBack = () => router.back();

    const afterSave = () => {
        // From Helper the page underneath is the Helper pop-up, so Save goes
        // to the item's own page instead, with its row outlined.
        if (fromHelper) {
            if (router.canDismiss()) router.dismissAll();
            router.replace(ownPageOf(editKind, itemId));
            return;
        }
        router.back();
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
        if (dateWriteCodeOf(found.kind) === 'weekday') {
            // The day the page shows is `weekdayShownOf`'s to say.
            const shown = weekdayShownOf(found);
            if (shown !== undefined) setPendingDay(shown);
        }
        if (dateWriteCodeOf(found.kind) === 'pickedDate') {
            const saved = savedDayOf(found);
            if (saved !== null) {
                // A kind that keeps a year of birth shows that year in the box.
                const year =
                    keepsBirthYearOf(found.kind)
                        ? (birthYearOf(found, new Date(appNow()).getFullYear()) ?? saved.year)
                        : saved.year;
                setPendingDate(civilDate(year, saved.month, saved.day, PICKER_HOUR, 0));
            }
        }
        const savedTime = timeOfDayOf(found);
        if (savedTime !== null) setPendingTime(savedTime);
        setTimeSet(savedTime !== null);
        if (keepsLeadChipsOf(found.kind)) {
            setReminders(found.reminders ?? []);
        }
        setNote(found.notes ?? '');
    }, [editingId]);
    const reading = useSavedRemindersOnce(isNew ? null : fillForm);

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
                id: newId(),
                amount: 0,
                unit: 'days',
                kind: 'clock',
                daysBefore: p.daysBefore,
                timeOfDay: p.timeOfDay,
            }]);
            return;
        }
        setReminders([...reminders, {
            id: newId(),
            amount: p.amount ?? 0,
            unit: p.unit ?? 'minutes',
            kind: 'offset',
        }]);
    };

    // The form as it stands: everything Save writes the reminder from.
    const formParts: AssembleFormParts = {
        existing,
        id: itemId,
        name: tempName.trim(),
        editKind,
        pendingDay,
        pendingTime,
        pendingDate,
        datePicked,
        timeSet,
        reminders,
        quarterlyStep,
        optionValues,
        note,
    };

    // The reminder as Save writes it from the form as it stands. Save writes
    // it; the Options sheet, the quick list and the AM or PM check ask it, so
    // each answers for what Save keeps.
    const formItem = (): ReminderItem => assembleFormItem(formParts);

    // The form as the page opened it, kept once: a new reminder's as it first
    // stood, an existing one's as it was filled from the saved reminder. What
    // the person changes after that is what Save has not kept.
    const [openedParts, setOpenedParts] = useState<AssembleFormParts | null>(null);
    if (openedParts === null && (isNew || existing !== null)) setOpenedParts(formParts);
    const unsaved = openedParts !== null && formChangedSinceOpened(openedParts, formParts);

    // Leaving with a change not saved asks first, whichever way the page is left.
    const { leavingCheck, leaveFreely } = useLeavingUnsaved(
        unsaved,
        isNew
            ? 'This reminder is not saved yet. To keep it, stay on this page and tap Save.'
            : 'Your changes are not saved yet. To keep them, stay on this page and tap Save.',
    );

    // While adding and changing wait for the purchase, the app closes the page
    // itself, and nothing on it can be saved, so it goes without being asked.
    useFocusEffect(useCallback(() => {
        let alive = true;
        void addingAndChangingWaits().then((waits) => {
            if (!waits || !alive) return;
            leaveFreely();
            router.back();
        });
        return () => { alive = false; };
    }, [router, leaveFreely]));

    // Save takes one tap until it has finished: while one save is under way,
    // or has succeeded and the page is leaving, another tap does nothing.
    const savingRef = useRef(false);
    const persist = async () => {
        if (savingRef.current) return;
        savingRef.current = true;
        if (await addingAndChangingWaits()) {
            savingRef.current = false;
            return;
        }
        const next = formItem();

        const saved = await saveReminderItem(next);
        // Not saved, and said: the form stays as it is.
        if (!saved) {
            savingRef.current = false;
            return;
        }
        // Saved, so nothing is left to ask about when the page leaves.
        leaveFreely();
        if (editingId) afterSave();
        else askToBackUp();
    };

    const formNow = formItem();
    // The AM or PM check is asked when Save writes a time that the 12-hour
    // spinner set on this visit, and on a new reminder still at its opening
    // noon (Patrick's decision). A time typed on the 24-hour clock, or one
    // saved on an earlier visit and left alone, is not asked about.
    const checkAmPm = timeOfDayOf(formNow) !== null
        && (timeSetBy === '12h' || (isNew && timeSetBy === 'untouched'));
    // The sheet holds the options this reminder is offered; Save asks none of
    // them, and an unanswered one reads as Fixed or Drop it (Options build
    // sheet, Step 4). "If it is missed" is asked only of a reminder with a
    // time (#160-new). The quick list comes from the same place as Scheduled
    // Reminders' details (Step 5).
    const { cases: sheetCases } = sheetCasesOfReminder(formNow);
    const chosenLines = chosenOptionLinesFor(formNow, optionValues);

    // The one pop-up at Save is the AM or PM check.
    const finishSave = () => {
        if (checkAmPm) {
            setShowSaveCheck(true);
            return;
        }
        void persist();
    };

    // Save checks the form as it stands at the tap, at that one moment, as
    // the save itself does.
    const save = () => {
        const now = appNow();
        // The keyboard goes away first, so it cannot sit over the pop-up with
        // its box hidden behind it (Patrick, 171-new).
        Keyboard.dismiss();
        if (!tempName.trim()) {
            warnNameMissing();
            return;
        }
        if (dateCode === 'pickedDate' && !typedDateValid) {
            warnTypedDateNotReal();
            return;
        }
        // A birthdate still to come is not saved (finding 72).
        if (keepsBirthYearOf(editKind)) {
            if (calendarDaysBetween(now, pendingDate.getTime()) > 0) {
                Alert.alert('Check Birthdate', 'This birthdate has not happened yet. Please check the date and the year.');
                return;
            }
        }
        // An option can stop Save until it is put right; its button opens
        // that option's page.
        const { offeredIds } = sheetCasesOfReminder(formItem());
        const stopping = saveStopOf(optionValues, offeredIds, { year: new Date(now).getFullYear() });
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

    const header = (headerRight?: ReactNode) => (
        <PageHeader
            left={<HeaderButton label="Back" onPress={goBack} />}
            title={isNew ? 'New' : 'Edit'}
            right={headerRight}
        />
    );

    // There is no form to fill in, or to save, without the reminder it is for.
    if (!isNew && existing === null) {
        return (
            <View style={styles.container}>
                <PageFrame headerColor={theme.header} header={header()}>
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

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={header(sheetCases.length > 0 ? (
                    <HeaderButton
                        label="Options"
                        onPress={() => {
                            setOptionsStartId(null);
                            setShowOptions(true);
                        }}
                    />
                ) : undefined)}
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
                <InputLabel roomAbove>Name</InputLabel>
                <TextInput
                    style={[styles.input, roomyForm && styles.roomyNameInput]}
                    value={tempName}
                    onChangeText={setTempName}
                    placeholder={namePlaceholderTextOf(editKind)}
                    placeholderTextColor={theme.mutedText}
                    autoFocus={!editingId}
                />

                {dateCode === 'weekday' && (
                    <View style={styles.chipRow}>
                        {DAY_NAMES.map((d, i) => (
                            <Chip key={d} label={d} on={pendingDay === i} onPress={() => setPendingDay(i)} />
                        ))}
                    </View>
                )}

                {/* The time on its own, for a kind whose date is not picked.
                    The table says whether the time is always written, or may
                    be left off and waits behind Set time. */}
                {timeCode === 'ifPendingTime' && pendingTime === null && !openTimeWith12h && (
                    <View style={roomyForm ? styles.roomyTimeSection : undefined}>
                    <Chip
                        label="Set time"
                        onPress={() => setOpenTimeWith12h(true)}
                    />
                    </View>
                )}

                {(timeCode === 'alwaysPendingTime'
                    || (timeCode === 'ifPendingTime' && (pendingTime !== null || openTimeWith12h))) && (
                    <View style={roomyForm ? styles.roomyTimeSection : undefined}>
                    <DateTimeControl
                        mode="time"
                        time={pendingTime ?? PICKER_TIME}
                        onTimeChange={timePicked}
                        timeLabel="Time"
                        optionalTime={timeCode === 'ifPendingTime'}
                        timeSet={timeCode === 'ifPendingTime' ? pendingTime !== null : true}
                        startWith12h={openTimeWith12h}
                        onClearTime={timeCode === 'ifPendingTime' ? () => {
                            setPendingTime(null);
                            setTimeSetBy('untouched');
                            setOpenTimeWith12h(false);
                        } : undefined}
                    />
                    </View>
                )}

                {/* The picked date with its time. An option that picks the day
                    hides the date half; the table says the label, whether the
                    year is a year of birth, and whether the time may be left
                    off, with No time as the way back. */}
                {dateCode === 'pickedDate' && (
                    <DateTimeControl
                        mode={dayPickedByOption(optionValues) ? 'time' : 'datetime'}
                        value={pendingDate}
                        onChange={(d) => {
                            const dateMoved = !sameCalendarDay(d.getTime(), pendingDate.getTime());
                            setPendingDate(d);
                            setDatePicked(true);
                            if (dateMoved) {
                                setOptionValues(clearDayPickers(optionValues));
                            }
                        }}
                        time={pendingTime ?? PICKER_TIME}
                        onTimeChange={timePicked}
                        dateLabel={dateLabelTextOf(editKind)}
                        timeLabel="Time"
                        yearOfBirth={keepsBirthYearOf(editKind)}
                        onValidityChange={setTypedDateValid}
                        optionalTime={timeCode === 'ifTimeSet'}
                        timeSet={timeCode === 'ifTimeSet' ? timeSet : true}
                        onClearTime={timeCode === 'ifTimeSet' ? () => {
                            setTimeSet(false);
                            setTimeSetBy('untouched');
                            setReminders((list) => list.filter((one) => one.kind === 'clock'));
                        } : undefined}
                    />
                )}

                {hasQuarterlyStepOf(editKind) && (
                    <View style={styles.chipRow}>
                        {QUARTERLY_STEP_CHIPS.map((step) => (
                            <Chip
                                key={step}
                                label={`${quarterlyStepDaysOf(step)} days`}
                                on={quarterlyStep === step}
                                onPress={() => {
                                    setQuarterlyStep(quarterlyStep === step ? 'none' : step);
                                }}
                            />
                        ))}
                    </View>
                )}

                {keepsLeadChipsOf(editKind) && (
                    <>
                        <InputLabel roomAbove>Reminders before</InputLabel>
                        <View style={styles.chipRow}>
                            {BEFORE_PRESETS.map((p) => (
                                <Chip
                                    key={p.label}
                                    label={p.label}
                                    on={isPresetSelected(p)}
                                    asleep={offsetChipsAsleep && p.kind === 'offset'}
                                    onPress={() => togglePreset(p)}
                                />
                            ))}
                        </View>
                    </>
                )}

                <InputLabel roomAbove style={roomyForm && styles.roomyNoteLabel}>Note:</InputLabel>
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
                        <InputLabel roomAbove>Options</InputLabel>
                        <Card style={styles.optionRow}>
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
                        </Card>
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
                <Popup
                    title="Before Saving"
                    quiet="Go Back"
                    onQuiet={() => setShowSaveCheck(false)}
                    solid="Save"
                    onSolid={() => {
                        setShowSaveCheck(false);
                        void persist();
                    }}
                >
                    <PopupWords>
                        Make sure the morning or evening setting is the one you mean.
                    </PopupWords>
                </Popup>
            </Cover>
            {leavingCheck}
        </KeyboardAvoidingView>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        formBody: { flex: 1 },
        formScroll: { flex: 1 },
        form: { paddingHorizontal: 16, paddingBottom: 40 },
        gone: { color: t.bodyText, fontSize: 16, marginTop: 28, textAlign: 'center' },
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
        // A kind whose table row asks for a roomy form, Daily's every-day
        // New and Edit, gets extra room between Name, the time and Note.
        roomyNameInput: { marginBottom: 12 },
        roomyTimeSection: { paddingVertical: 36, marginVertical: 8 },
        roomyNoteLabel: { marginTop: 28 },
        chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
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
        optionRow: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 10,
            paddingHorizontal: 12,
            gap: 8,
            marginBottom: 8,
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
