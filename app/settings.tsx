import { Cover } from '../components/Cover';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    Alert,
    Linking,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import DateTimeControl from '../components/DateTimeControl';
import { Card } from '../components/Card';
import { LinkWords } from '../components/lettering';
import { HomeButton, PageFrame, PageHeader } from '../components/PageFrame';
import { Popup, PopupButton } from '../components/Popup';
import { ReadFailure } from '../components/ReadFailure';
import { useReadWhenSeen } from '../components/SavedReminders';
import { warnYourNameMissing } from '../components/save-messages';
import { appNow } from '../constants/app-clock';
import { APP_VERSION, TEST_CLOCK_BUILD } from '../constants/build-variant';
import { DAY_NAMES, civilDayOf, fullDateText, timeOfDayAt, timeOn, twelveHourTime, twelveHourTimeOf, weekdayOf, type TimeOfDay } from '../constants/dates';
import { APP_NAME, PAGE_LABELS } from '../constants/page-names';
import { useTheme, useThemeControls } from '../constants/Themes';
import { LOOK_STEPS_EACH_WAY, Theme } from '../constants/theme-colors';
import { GUIDE_SECTIONS } from '../constants/user-guide';
import { sendAppLog } from '../modules/app-log-send';
import { phoneStorage } from '../modules/phone-storage';
import { isYesParam } from '../modules/page-params';
import { setAlerts } from '../modules/reminder-items';
import { THE_CLOCK, clearTestClock, setTestClock, testClockSet } from '../modules/test-clock';
import { readUserName, writeUserName } from '../modules/user-name';
import { readClockTimes, writeClockTime } from '../scheduler/clocktimes';
import type { ClockTimes } from '../scheduler/leadmoments';

const FEEDBACK_MAIL = 'jojoMurphy@tuta.com';

/** The subject of a Feedback letter, and the first line inside it. */
const FEEDBACK_SUBJECT = `${APP_NAME} Feedback`;

type WorkedAnswer = 'Yes' | 'Mostly' | 'No' | '';

/** What the person has put on the Feedback form. */
type FeedbackAnswers = {
    worked: WorkedAnswer;
    confusing: string;
    wanted: string;
    other: string;
    rating: number;
};

/** The form as it opens: nothing answered, and the rating in the middle. */
const NO_ANSWERS: FeedbackAnswers = { worked: '', confusing: '', wanted: '', other: '', rating: 50 };

/** The five answers as a letter carries them, with or without the App's log. */
function feedbackLetterBody(answers: FeedbackAnswers): string {
    return `${FEEDBACK_SUBJECT}\n\n` +
        `1. Did the app work correctly?\n${answers.worked || '(not answered)'}\n\n` +
        `2. Do you find anything confusing or hard to use?\n${answers.confusing.trim() || '(none)'}\n\n` +
        `3. Are there any features you would like it to have?\n${answers.wanted.trim() || '(none)'}\n\n` +
        `4. Do you have any other comments or suggestions?\n${answers.other.trim() || '(none)'}\n\n` +
        `5. Rating: ${answers.rating}%`;
}

/** The person's name, or nothing when none is given, and the three times. */
type NameAndTimes = { name: string | null; times: ClockTimes };

// The three Settings times. Each row's label and hint, and the time pop-up's
// title, read this one list.
const CLOCK_TIME_ROWS: { which: keyof ClockTimes; label: string; hint: string }[] = [
    { which: 'morning', label: 'Morning Reminder Time', hint: 'Used by "Morning of" alerts' },
    { which: 'midday', label: 'Midday Reminder Time', hint: 'Used by "Day Before" / "2 Days Before" alerts' },
    { which: 'evening', label: 'Evening Reminder Time', hint: 'Used by "Night Before" / week / month alerts' },
];

/** The app's clock as the Test Clock row shows it: "Sun, Mar 14, 2027 at 2:31 AM". */
function appClockText(stamp: number): string {
    const on = civilDayOf(stamp);
    return `${DAY_NAMES[weekdayOf(on)]}, ${fullDateText(on.year, on.month, on.day)} at ${twelveHourTimeOf(stamp)}`;
}

// Every step has its own word, so the last tap is seen to land (Patrick,
// finding 108). The end words belong to the last step either way.
function lookShiftLabel(n: number): string {
    if (n <= -LOOK_STEPS_EACH_WAY) return 'Lightest';
    if (n === -2) return 'Lighter';
    if (n === -1) return 'A bit lighter';
    if (n === 0) return 'Middle';
    if (n === 1) return 'A bit darker';
    if (n === 2) return 'Darker';
    return 'Darkest';
}

function LookStepper({
    label,
    value,
    onChange,
    styles,
}: {
    label: string;
    value: number;
    onChange: (n: number) => void;
    styles: ReturnType<typeof makeStyles>;
}) {
    return (
        <View style={[styles.settingRow, styles.settingRowBorder]}>
            <Text style={[styles.settingLabel, styles.choiceLabel]}>{label}</Text>
            <View style={styles.lookStepRow}>
                <TouchableOpacity
                    style={[styles.ratingStep, value <= -LOOK_STEPS_EACH_WAY && styles.lookStepDim]}
                    onPress={() => onChange(value - 1)}
                    disabled={value <= -LOOK_STEPS_EACH_WAY}
                >
                    <Text style={styles.ratingStepText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.lookStepValue}>{lookShiftLabel(value)}</Text>
                <TouchableOpacity
                    style={[styles.ratingStep, value >= LOOK_STEPS_EACH_WAY && styles.lookStepDim]}
                    onPress={() => onChange(value + 1)}
                    disabled={value >= LOOK_STEPS_EACH_WAY}
                >
                    <Text style={styles.ratingStepText}>+</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

// The Feedback form. The Settings page keeps its answers and hands them in,
// so they are still here when the person comes back from the Guide; the page
// empties them when the form is closed.
function FeedbackForm({
    answers,
    onAnswers,
    onClose,
    onOpenGuide,
}: {
    answers: FeedbackAnswers;
    /** Changes the answers, from what they are when the change is made. */
    onAnswers: (change: (was: FeedbackAnswers) => FeedbackAnswers) => void;
    onClose: () => void;
    /** Opens the Guide at its section on sending the App's log. */
    onOpenGuide: () => void;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const { worked, confusing, wanted, other, rating } = answers;
    const answer = <Which extends keyof FeedbackAnswers>(which: Which, value: FeedbackAnswers[Which]) =>
        onAnswers((was) => ({ ...was, [which]: value }));
    const stepRating = (by: number) =>
        onAnswers((was) => ({ ...was, rating: Math.min(100, Math.max(0, was.rating + by)) }));
    // One sending at a time: the button says Please wait while the file is
    // made and the letter is open.
    const [sendingLog, setSendingLog] = useState(false);

    const sendFeedback = async () => {
        const url =
            `mailto:${FEEDBACK_MAIL}` +
            `?subject=${encodeURIComponent(FEEDBACK_SUBJECT)}` +
            `&body=${encodeURIComponent(feedbackLetterBody(answers))}`;
        try {
            await Linking.openURL(url);
            onClose();
        } catch {
            Alert.alert('Mail did not open', 'Copy your notes and send them from Mail when you can.');
        }
    };

    // The same letter with the App's log attached as a file. It goes through
    // the phone's own Mail, the one way a letter can carry a file; Send
    // Feedback stays as it is, which any mail app on the phone can open.
    const sendWithLog = async () => {
        setSendingLog(true);
        const sending = await sendAppLog({
            to: FEEDBACK_MAIL,
            subject: `${FEEDBACK_SUBJECT}, with the App's log`,
            body: `${feedbackLetterBody(answers)}\n\nThe App's log is attached. Reminder names and notes are X-ed out.`,
        });
        setSendingLog(false);
        if (sending === 'left') {
            onClose();
        } else if (sending === 'noMail') {
            Alert.alert(
                'Mail is not set up',
                "The App's log is sent from the iPhone's own Mail app, and Mail has no account on this phone. The User's Guide tells you what to do.",
                [{ text: 'OK', style: 'cancel' }, { text: 'Open the Guide', onPress: onOpenGuide }],
            );
        } else if (sending === 'failed') {
            Alert.alert("The App's log was not sent", 'Something went wrong while preparing it. Nothing was sent.');
        }
    };

    return (
        <Popup
            title="Feedback"
            avoidKeyboard
            quiet="Cancel"
            onQuiet={onClose}
            solid="Send Feedback"
            onSolid={sendFeedback}
        >
            <Text style={styles.feedbackInvite}>
                {"Do you have an idea, or did something not work right? I'd love to hear it."}
            </Text>
            <Text style={styles.feedbackQuestion}>Did the app work correctly?</Text>
            <View style={styles.feedbackChoiceRow}>
                {(['Yes', 'Mostly', 'No'] as const).map((one) => (
                    <TouchableOpacity
                        key={one}
                        style={[styles.choiceBtn, worked === one && styles.choiceBtnActive]}
                        onPress={() => answer('worked', one)}
                    >
                        <Text style={[styles.choiceText, worked === one && styles.choiceTextActive]}>
                            {one}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
            <Text style={styles.feedbackQuestion}>Do you find anything confusing or hard to use?</Text>
            <TextInput
                style={styles.feedbackBox}
                value={confusing}
                onChangeText={(text) => answer('confusing', text)}
                placeholder="Describe anything confusing…"
                placeholderTextColor={theme.mutedText}
                multiline
            />
            <Text style={styles.feedbackQuestion}>Are there any features you would like it to have?</Text>
            <TextInput
                style={styles.feedbackBox}
                value={wanted}
                onChangeText={(text) => answer('wanted', text)}
                placeholder="Your most wanted feature…"
                placeholderTextColor={theme.mutedText}
                multiline
            />
            <Text style={styles.feedbackQuestion}>Do you have any other comments or suggestions?</Text>
            <TextInput
                style={styles.feedbackBox}
                value={other}
                onChangeText={(text) => answer('other', text)}
                placeholder="Anything else…"
                placeholderTextColor={theme.mutedText}
                multiline
            />
            <Text style={styles.feedbackQuestion}>How would you rate this app?</Text>
            <View style={styles.ratingLabels}>
                <Text style={styles.feedbackInvite}>{"I don't like it"}</Text>
                <Text style={styles.feedbackInvite}>I really like it</Text>
            </View>
            <View style={styles.ratingRow}>
                <TouchableOpacity
                    style={styles.ratingStep}
                    onPress={() => stepRating(-5)}
                >
                    <Text style={styles.ratingStepText}>◀</Text>
                </TouchableOpacity>
                <Text style={styles.ratingValue}>{rating}%</Text>
                <TouchableOpacity
                    style={styles.ratingStep}
                    onPress={() => stepRating(5)}
                >
                    <Text style={styles.ratingStepText}>▶</Text>
                </TouchableOpacity>
            </View>
            <Text style={styles.feedbackQuestion}>If something went wrong</Text>
            <Text style={styles.feedbackInvite}>
                {"You can also send me the app's own record of what happened, so I can find the fault. Your reminder names and notes are X-ed out before it leaves your phone."}
            </Text>
            <LinkWords onPress={onOpenGuide} style={styles.feedbackLink}>
                What is sent, and how to describe a reminder
            </LinkWords>
            <PopupButton
                look="quiet"
                label="Send with App's Log"
                onPress={sendWithLog}
                waiting={sendingLog}
                style={styles.feedbackLogButton}
            />
            <Text style={styles.feedbackThanks}>THANK YOU VERY MUCH</Text>
            <Text style={styles.feedbackAppreciate}>I appreciate your feedback</Text>
        </Popup>
    );
}

export default function SettingsScreen() {
    const router = useRouter();
    const { openFeedback } = useLocalSearchParams<{ openFeedback?: string | string[] }>();
    const theme = useTheme();
    const styles = makeStyles(theme);
    const { themeName, setThemeName, popupStyle, setPopupStyle, letteringShift, setLetteringShift, pageShift, setPageShift } = useThemeControls();
    // The name and the three times as last read from the phone. Null until the
    // first read; 'unread' when the phone would not hand them over, which is not
    // the same as none set, so the page says so rather than showing the app's own.
    const [saved, setSaved] = useState<NameAndTimes | 'unread' | null>(null);
    // The name being typed. It is its own, so a read never writes over it.
    const [newUserName, setNewUserName] = useState('');
    const [editingName, setEditingName] = useState(false);
    const [showTimeModal, setShowTimeModal] = useState(false);
    const [editingWhich, setEditingWhich] = useState<keyof ClockTimes>('morning');
    const [pendingTime, setPendingTime] = useState<TimeOfDay | null>(null);
    // The Test Clock pop-up, in the test clock build only: the day and the
    // clock time being picked for the app's clock.
    const [showClockModal, setShowClockModal] = useState(false);
    const [pendingClockDay, setPendingClockDay] = useState<Date>(() => new Date(appNow()));
    const [pendingClockTime, setPendingClockTime] = useState<TimeOfDay>(() => timeOfDayAt(appNow()));
    // Feedback opens from its Settings row, from this page's own could-not-read
    // warning, and as the page opens when another page's warning sends someone
    // here with `openFeedback`.
    const [showFeedback, setShowFeedback] = useState(() => isYesParam(openFeedback));
    // What is on the Feedback form. Kept here, so the form has it again when
    // the person comes back from the Guide, and emptied when the form closes.
    const [feedbackAnswers, setFeedbackAnswers] = useState<FeedbackAnswers>(NO_ANSWERS);
    // A pop-up is drawn over every page, so Feedback shows only while
    // Settings is the page in view: it steps aside when its link opens the
    // Guide, and is there again on the way back.
    const settingsInView = useIsFocused();

    const closeFeedback = () => {
        setShowFeedback(false);
        setFeedbackAnswers(NO_ANSWERS);
    };

    // Read when the page comes into view and when the app comes back to the
    // front, as the other pages read theirs, and again after each save, so the
    // page shows what the phone holds.
    const readNameAndTimes = useCallback(async () => {
        try {
            const [name, times] = await Promise.all([
                readUserName(phoneStorage),
                readClockTimes(phoneStorage),
            ]);
            setSaved({ name, times });
        } catch {
            setSaved('unread');
        }
    }, []);
    useReadWhenSeen(readNameAndTimes);
    const read = saved === 'unread' ? null : saved;

    // A Settings time, shown the way the app writes a time. Blank until read.
    const shownTime = (which: keyof ClockTimes) =>
        read === null ? '' : twelveHourTime(read.times[which].hour, read.times[which].minute);

    const openTimeEditor = (which: keyof ClockTimes) => {
        if (read === null) return;
        setPendingTime(read.times[which]);
        setEditingWhich(which);
        setShowTimeModal(true);
    };

    const openNameEditor = () => {
        if (read === null) return;
        setNewUserName(read.name ?? '');
        setEditingName(true);
    };

    const saveTime = async () => {
        if (pendingTime === null) return;
        if (!(await writeClockTime(phoneStorage, editingWhich, pendingTime, appNow()))) return;
        await readNameAndTimes();
        await setAlerts();
        setShowTimeModal(false);
    };

    const saveUserName = async () => {
        if (!newUserName.trim()) {
            warnYourNameMissing();
            return;
        }
        if (!(await writeUserName(phoneStorage, newUserName.trim()))) return;
        setEditingName(false);
        await readNameAndTimes();
        Alert.alert('Saved', 'Your name has been updated.');
    };

    const openClockEditor = () => {
        const now = appNow();
        setPendingClockDay(new Date(now));
        setPendingClockTime(timeOfDayAt(now));
        setShowClockModal(true);
    };

    // The clock set, the scheduler runs as it does after a Settings time: the
    // day rolls over and the alerts are set. The opening notice speaks at the
    // next opening.
    const saveClock = async () => {
        const moment = timeOn(civilDayOf(pendingClockDay.getTime()), pendingClockTime.hour, pendingClockTime.minute);
        const outcome = await setTestClock(moment);
        if (outcome === 'behind') {
            Alert.alert(THE_CLOCK, "The app's clock can only be set ahead of the phone's time.");
            return;
        }
        if (outcome !== 'set') return;
        setShowClockModal(false);
        await setAlerts();
    };

    // The page reads again after the clock is put back, as after each save,
    // so its rows show the phone's time at once.
    const backToPhoneTime = async () => {
        if (!(await clearTestClock())) return;
        await readNameAndTimes();
        await setAlerts();
    };

    return (
        <View style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={<PageHeader left={<HomeButton />} title={PAGE_LABELS.settings} />}
            >

                <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 12 }}>

                    <Text style={styles.sectionHeader}>Appearance</Text>
                    <Card atPageWidth>
                        <View style={styles.choiceRow}>
                            <Text style={[styles.settingLabel, styles.choiceLabel]}>App Colors</Text>
                            <TouchableOpacity
                                style={[styles.choiceBtn, themeName === 'light' && styles.choiceBtnActive]}
                                onPress={() => setThemeName('light')}
                            >
                                <Text style={[styles.choiceText, themeName === 'light' && styles.choiceTextActive]}>Light</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.choiceBtn, themeName === 'dark' && styles.choiceBtnActive]}
                                onPress={() => setThemeName('dark')}
                            >
                                <Text style={[styles.choiceText, themeName === 'dark' && styles.choiceTextActive]}>Dark</Text>
                            </TouchableOpacity>
                        </View>
                        <View style={[styles.choiceRow, styles.settingRowBorder]}>
                            <Text style={[styles.settingLabel, styles.choiceLabel]}>Popup Colors</Text>
                            <TouchableOpacity
                                style={[styles.choiceBtn, popupStyle === 'match' && styles.choiceBtnActive]}
                                onPress={() => setPopupStyle('match')}
                            >
                                <Text style={[styles.choiceText, popupStyle === 'match' && styles.choiceTextActive]}>Match App</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.choiceBtn, popupStyle === 'phone' && styles.choiceBtnActive]}
                                onPress={() => setPopupStyle('phone')}
                            >
                                <Text style={[styles.choiceText, popupStyle === 'phone' && styles.choiceTextActive]}>Follow iPhone</Text>
                            </TouchableOpacity>
                        </View>
                        <LookStepper
                            label="Letters"
                            value={letteringShift}
                            onChange={setLetteringShift}
                            styles={styles}
                        />
                        <LookStepper
                            label="Page"
                            value={pageShift}
                            onChange={setPageShift}
                            styles={styles}
                        />
                    </Card>

                    <Text style={styles.sectionHeader}>Profile</Text>
                    <Card atPageWidth>
                        {saved === 'unread' ? (
                            <ReadFailure
                                title={`${APP_NAME} could not read your name and reminder times.`}
                                leftAlone="Your name and times on this phone were left alone."
                                onFeedback={() => setShowFeedback(true)}
                            />
                        ) : (
                            <View style={styles.settingRow}>
                                <Text style={styles.settingLabel}>Your Name</Text>
                                {editingName ? (
                                    <View style={styles.nameEditRow}>
                                        <TextInput
                                            style={styles.nameInput}
                                            value={newUserName}
                                            onChangeText={setNewUserName}
                                            autoFocus={true}
                                        />
                                        <TouchableOpacity style={styles.saveBtn} onPress={saveUserName}>
                                            <Text style={styles.saveBtnText}>Save</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <TouchableOpacity onPress={openNameEditor}>
                                        <Text style={styles.settingValue}>{read === null ? '' : read.name || 'Tap to set'}</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}
                    </Card>

                    <Text style={styles.sectionHeader}>Reminders</Text>
                    <Card atPageWidth>
                        {saved === 'unread' ? null : CLOCK_TIME_ROWS.map((row, i) => (
                            <TouchableOpacity
                                key={row.which}
                                style={[styles.settingRow, i > 0 && styles.settingRowBorder]}
                                onPress={() => openTimeEditor(row.which)}
                            >
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.settingLabel}>{row.label}</Text>
                                    <Text style={styles.settingHint}>{row.hint}</Text>
                                </View>
                                <Text style={styles.settingValue}>{shownTime(row.which)}</Text>
                            </TouchableOpacity>
                        ))}
                        <TouchableOpacity
                            style={[styles.settingRow, saved !== 'unread' && styles.settingRowBorder]}
                            onPress={() => router.push('/reminders')}
                        >
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingLabel}>{PAGE_LABELS.reminders}</Text>
                                <Text style={styles.settingHint}>See what the app is set to remind you about</Text>
                            </View>
                            <Text style={styles.settingArrow}>›</Text>
                        </TouchableOpacity>
                    </Card>

                    <Text style={styles.sectionHeader}>Backup</Text>
                    <Card atPageWidth>
                        <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/backup')}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingLabel}>{PAGE_LABELS.backup}</Text>
                                <Text style={styles.settingHint}>Save or restore all your data</Text>
                            </View>
                            <Text style={styles.settingArrow}>›</Text>
                        </TouchableOpacity>
                    </Card>

                    <Card atPageWidth style={styles.tileAfter}>
                        <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/user-guide')}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingLabel}>{PAGE_LABELS.userGuide}</Text>
                                <Text style={styles.settingHint}>How to use this app</Text>
                            </View>
                            <Text style={styles.settingArrow}>›</Text>
                        </TouchableOpacity>
                    </Card>

                    <Card atPageWidth style={styles.tileAfter}>
                        <TouchableOpacity style={styles.settingRow} onPress={() => setShowFeedback(true)}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingLabel}>Feedback</Text>
                                <Text style={styles.settingHint}>Suggest an improvement</Text>
                            </View>
                            <Text style={styles.settingArrow}>›</Text>
                        </TouchableOpacity>
                    </Card>

                    {TEST_CLOCK_BUILD && (
                        <>
                            <Text style={styles.sectionHeader}>Test Clock</Text>
                            <Card atPageWidth>
                                <TouchableOpacity style={styles.settingRow} onPress={openClockEditor}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.settingLabel}>{THE_CLOCK}</Text>
                                        <Text style={styles.settingHint}>{testClockSet() ? "Running ahead of the phone's clock" : "The phone's own time"}</Text>
                                    </View>
                                    <Text style={styles.settingValue}>{appClockText(appNow())}</Text>
                                </TouchableOpacity>
                                {testClockSet() && (
                                    <TouchableOpacity style={[styles.settingRow, styles.settingRowBorder]} onPress={backToPhoneTime}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.settingLabel}>{"Back to the phone's time"}</Text>
                                        </View>
                                        <Text style={styles.settingArrow}>›</Text>
                                    </TouchableOpacity>
                                )}
                            </Card>
                        </>
                    )}

                    <Text style={styles.versionText}>{APP_NAME}{APP_VERSION ? ` v${APP_VERSION}` : ''}</Text>

                </ScrollView>
            </PageFrame>

                <Cover visible={showTimeModal}>
                    <Popup
                        title={CLOCK_TIME_ROWS.find((row) => row.which === editingWhich)?.label}
                        quiet="Cancel"
                        onQuiet={() => setShowTimeModal(false)}
                        solid="Save"
                        onSolid={saveTime}
                    >
                        <DateTimeControl
                            mode="time"
                            time={pendingTime ?? undefined}
                            onTimeChange={setPendingTime}
                            timeLabel="Time"
                        />
                    </Popup>
                </Cover>
                <Cover visible={showClockModal}>
                    <Popup
                        title={THE_CLOCK}
                        quiet="Cancel"
                        onQuiet={() => setShowClockModal(false)}
                        solid="Save"
                        onSolid={saveClock}
                    >
                        <DateTimeControl
                            mode="datetime"
                            value={pendingClockDay}
                            onChange={setPendingClockDay}
                            time={pendingClockTime}
                            onTimeChange={setPendingClockTime}
                            dateLabel="Day"
                            timeLabel="Time"
                        />
                    </Popup>
                </Cover>
                <Cover visible={showFeedback && settingsInView}>
                    <FeedbackForm
                        answers={feedbackAnswers}
                        onAnswers={setFeedbackAnswers}
                        onClose={closeFeedback}
                        onOpenGuide={() => router.push({ pathname: '/user-guide', params: { section: GUIDE_SECTIONS.sendingLog } })}
                    />
                </Cover>
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        scroll: { flex: 1 },
        sectionHeader: {
            fontSize: 13,
            fontWeight: '600',
            color: t.pill,
            paddingHorizontal: 16,
            paddingTop: 10,
            paddingBottom: 4,
            textTransform: 'uppercase',
            letterSpacing: 1,
        },
        tileAfter: { marginTop: 10 },
        settingRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 10,
            paddingHorizontal: 12,
        },
        settingRowBorder: {
            borderTopWidth: 0.5,
            borderTopColor: t.cardBorder,
        },
        settingLabel: { fontSize: 16, color: t.cardTitle, fontWeight: '500' },
        settingValue: { fontSize: 16, color: t.settingValue },
        settingArrow: { fontSize: 22, color: t.settingArrow },
        settingHint: { fontSize: 12, color: t.mutedText, marginTop: 2 },
        // Appearance choice buttons: solid = active, outlined = the
        // other option; active carries an invisible border for size match.
        // Label and buttons share one row to keep the page short.
        choiceRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingVertical: 10,
            paddingHorizontal: 12,
        },
        choiceLabel: { width: 100 },
        choiceBtn: {
            flex: 1,
            paddingVertical: 6,
            borderRadius: 16,
            borderWidth: 1.5,
            borderColor: t.cardTitle,
            backgroundColor: t.chip,
            alignItems: 'center',
        },
        choiceBtnActive: { backgroundColor: t.buttonPrimary, borderColor: t.buttonPrimary },
        choiceText: { color: t.cardTitle, fontWeight: '500', fontSize: 13 },
        choiceTextActive: { color: t.buttonPrimaryText },
        nameEditRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
        nameInput: {
            borderWidth: 0.5,
            borderColor: t.cardBorder,
            borderRadius: 8,
            padding: 8,
            fontSize: 16,
            color: t.bodyText,
            width: 150,
            backgroundColor: t.pageBackground,
        },
        saveBtn: {
            backgroundColor: t.buttonPrimary,
            padding: 8,
            borderRadius: 8,
        },
        saveBtnText: { color: t.buttonPrimaryText, fontWeight: '600' },
        versionText: {
            textAlign: 'center',
            color: t.mutedText,
            fontSize: 13,
            marginTop: 10,
            fontStyle: 'italic',
        },
        feedbackInvite: { fontSize: 14, fontStyle: 'italic', color: t.mutedText, marginBottom: 10, lineHeight: 20 },
        feedbackQuestion: { fontSize: 14, fontWeight: '600', color: t.cardTitle, marginBottom: 6, marginTop: 8 },
        feedbackChoiceRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
        feedbackBox: {
            borderWidth: 0.5,
            borderColor: t.cardBorder,
            borderRadius: 8,
            padding: 8,
            fontSize: 15,
            color: t.bodyText,
            backgroundColor: t.pageBackground,
            minHeight: 56,
            textAlignVertical: 'top',
            marginBottom: 4,
        },
        feedbackLink: { marginBottom: 10 },
        feedbackLogButton: { marginBottom: 8 },
        ratingLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
        ratingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 8 },
        ratingStep: {
            backgroundColor: t.buttonPrimary,
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
        },
        ratingStepText: { color: t.buttonPrimaryText, fontSize: 16, fontWeight: '600' },
        ratingValue: { fontSize: 18, fontWeight: '600', color: t.cardTitle, minWidth: 56, textAlign: 'center' },
        lookStepRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
        lookStepValue: {
            fontSize: 15,
            fontWeight: '600',
            color: t.settingValue,
            minWidth: 104,
            textAlign: 'center',
        },
        lookStepDim: { opacity: 0.35 },
        feedbackThanks: {
            fontSize: 15,
            fontWeight: '700',
            color: t.cardTitle,
            textAlign: 'center',
            marginTop: 8,
            letterSpacing: 0.5,
        },
        feedbackAppreciate: {
            fontSize: 14,
            fontStyle: 'italic',
            color: t.mutedText,
            textAlign: 'center',
            marginBottom: 8,
        },
    });