import { useEffect, useRef, useState } from 'react';
import { Cover } from './Cover';
import { Keyboard, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import {
    MONTH_NAMES,
    daysInMonth,
    dayThatExists,
    halfOfDay,
    halfOfDayToggled,
    hourOnesStepped,
    hourStepped,
    hourTensStepped,
    minuteOnesStepped,
    minuteStepped,
    minuteTensStepped,
    noonOn,
    paddedTwelveHourTime,
    twelveHourOf,
    twentyFourHourTime,
    typedDateOf,
    typedDateText,
    type TimeOfDay,
} from '../constants/dates';

// Shared date/time control (#58). One control for every page's date and
// time entry: spinners for the date with a type-in box under them, and
// two time boxes that each open the spinner pop-up.
//
// The rules it keeps:
// - The time is held as an hour and a minute, apart from any day, as the
//   saved reminder holds it. A moment that does not exist on one day, as
//   2:30 does not on the morning the clocks go ahead, can therefore
//   always be picked and is never shifted.
// - The typed date is MM/DD/YY; padding is automatic (7/4/26 -> 07/04/26)
//   when the box loses focus. While the text does not parse to a real
//   date, the control reports "not valid" via onValidityChange; the PAGE
//   blocks the save with a warning alert. The control shows a red border
//   as the visual hint once the box loses focus.
// - On a kind that keeps a year of birth (yearOfBirth), the box shows and
//   asks for the year in four digits and does not take two, since 45
//   could be 1945 or 2045 and nothing is guessed.
// - The spinner pop-up is one pop-up, handed the wheels to show: the
//   12-hour wheels from the 12-hour time, the digit spinner from the
//   24-hour box (#102-new). It works on its own draft, and only Done
//   hands the time to the form, so Cancel has nothing to undo: the form
//   keeps the time from when it opened, and opened from no time it stays
//   none.
// - mode='time' shows only the time half; mode='date' only the date half
//   (the Holidays typed dates use it). Default is the full date + time.
// - #3-new: optionalTime — a page may declare the time optional. While no
//   time is set (timeSet=false) the two time boxes sit dulled; tapping
//   either opens the wheels, and Done sets the time (onTimeChange fires).
//   After a time is set, No time is the way back (onClearTime fires).
// - Patrick, #150-new, built 170-new: when a time box is tapped, the keypad
//   goes away and the wheels sit at the bottom of the screen, so the page
//   stays in view. The page lets a tap on a button through without closing
//   the keypad, so opening the wheels closes it here.

const pad2 = (n: number) => String(n).padStart(2, '0');

interface Props {
    /** The date half: the picked day. The date half shows only when a page hands it over. */
    value?: Date;
    /** The date half's change: a new day was spun or typed. The day is at noon. */
    onChange?: (d: Date) => void;
    /** The time half, apart from any day. The time half shows only when a page hands it over. */
    time?: TimeOfDay;
    /** The time half's change: the pop-up's Done, with which wheels set it. */
    onTimeChange?: (t: TimeOfDay, via: '12h' | '24h') => void;
    mode?: 'datetime' | 'time' | 'date';
    dateLabel?: string;
    timeLabel?: string;
    /** The kind keeps a year of birth: the date box shows and asks all four digits of the year. */
    yearOfBirth?: boolean;
    // Fires whenever the typed date box goes valid/invalid. The page uses
    // the latest value to block Save with its warning alert.
    onValidityChange?: (ok: boolean) => void;
    // #3-new: the time is optional on this page. time stays a real time of
    // day (the sleeping display dulls it at whatever the page passes — noon
    // by convention); timeSet says whether the item actually has a time;
    // onClearTime fires from No time.
    optionalTime?: boolean;
    timeSet?: boolean;
    onClearTime?: () => void;
    // #102-new: open the 12-hour wheels as soon as this control is shown.
    // Daily’s Set time uses it so the wheels appear without a second tap.
    startWith12h?: boolean;
}

/**
 * One up-and-down arrow pair with its reading between them (finding 91: its
 * own piece, outside the control, so a tap does not make every arrow anew).
 */
function Stepper({ display, caption, up, down, displayStyle }: {
    display: string; caption: string; up: () => void; down: () => void; displayStyle: object;
}) {
    const theme = useTheme();
    const styles = stepperStyles(theme);
    return (
        <View style={{ alignItems: 'center' }}>
            {/* #62: hitSlop widens the TAP area ~5px each side beyond the drawn
                circle (40px drawn ≈ 50px tappable) — Patrick found the #58
                circles hard to tap on the phone. */}
            <TouchableOpacity style={styles.adjBtn} onPress={up} hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}>
                <Text style={styles.adjText}>▲</Text>
            </TouchableOpacity>
            <Text style={displayStyle}>{display}</Text>
            <TouchableOpacity style={styles.adjBtn} onPress={down} hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}>
                <Text style={styles.adjText}>▼</Text>
            </TouchableOpacity>
            {caption !== '' && <Text style={styles.caption}>{caption}</Text>}
        </View>
    );
}

export default function DateTimeControl({
    value,
    onChange,
    time,
    onTimeChange,
    mode = 'datetime',
    dateLabel = 'Due Date',
    timeLabel = 'Due Time',
    yearOfBirth = false,
    onValidityChange,
    optionalTime = false,
    timeSet = true,
    onClearTime,
    startWith12h = false,
}: Props) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const insets = useSafeAreaInsets();

    // Asleep = the page says the time is optional and none is set right now.
    const timeAsleep = optionalTime && !timeSet;

    const dateTextOf = (d: Date) =>
        typedDateText(d.getFullYear(), d.getMonth(), d.getDate(), yearOfBirth);

    const [dateText, setDateText] = useState(value === undefined ? '' : dateTextOf(value));
    const [dateBad, setDateBad] = useState(false);

    // The pop-up's own draft (finding 76): the wheels turn it, and only Done
    // hands it to the form. While it is open, the boxes behind keep showing
    // the form's time.
    const [openWheels, setOpenWheels] = useState<'12h' | '24h' | null>(null);
    const [draft, setDraft] = useState<TimeOfDay | null>(null);
    const wasAsleepAtOpen = useRef(false);

    // While the date box is being typed in, spinner-driven rewrites of it
    // are held off so we never fight the user's keystrokes.
    const dateFocused = useRef(false);
    // Half a second in which the wheels will not open again after Cancel or
    // Done. Kept from 170-new; the fault it guarded against is not recorded
    // (finding 94).
    const ignoreOpenUntil = useRef(0);
    const didAutoOpen12h = useRef(false);

    // An EMPTY date box means "never mind what I typed" (#59, Patrick's
    // call): it counts as valid — the spinners always hold a real value, and
    // blur repaints the box from them — so clearing a bad entry can never
    // leave the red border stuck or Save blocked.
    const dateOk = mode === 'time' || value === undefined
        || dateText.trim() === '' || typedDateOf(dateText, yearOfBirth) !== null;
    const lastReported = useRef<boolean | null>(null);
    useEffect(() => {
        if (lastReported.current !== dateOk) {
            lastReported.current = dateOk;
            onValidityChange?.(dateOk);
        }
    }, [dateOk, onValidityChange]);

    // When the page hands in a new value (form opened, item edited, or a
    // spin just happened), repaint the date box unless it is being typed in.
    useEffect(() => {
        if (value !== undefined && !dateFocused.current) {
            setDateText(typedDateText(value.getFullYear(), value.getMonth(), value.getDate(), yearOfBirth));
            setDateBad(false);
        }
    }, [value, yearOfBirth]);

    // ---- the date spinners ----

    const spinDate = (
        change: (on: { year: number; month: number; day: number }) => { year: number; month: number; day: number },
    ) => {
        if (value === undefined) return;
        const next = change({ year: value.getFullYear(), month: value.getMonth(), day: value.getDate() });
        onChange?.(new Date(noonOn(next.year, next.month, next.day)));
    };

    const adjustMonth = (delta: number) => spinDate(({ year, month, day }) => {
        const m = (month + delta + 12) % 12;
        return { year, month: m, day: dayThatExists(year, m, day) };
    });

    const adjustDay = (delta: number) => spinDate(({ year, month, day }) => {
        const max = daysInMonth(year, month);
        return { year, month, day: ((day - 1 + delta + max) % max) + 1 };
    });

    const adjustYear = (delta: number) => spinDate(({ year, month, day }) => {
        const y = year + delta;
        return { year: y, month, day: dayThatExists(y, month, day) };
    });

    // ---- the time wheels ----

    const turnDraft = (change: (t: TimeOfDay) => TimeOfDay) => {
        setDraft((t) => (t === null ? t : change(t)));
    };

    const openSpinner = (which: '12h' | '24h') => {
        if (time === undefined) return;
        if (Date.now() < ignoreOpenUntil.current) return;
        Keyboard.dismiss();
        wasAsleepAtOpen.current = timeAsleep;
        setDraft({ ...time });
        setOpenWheels(which);
    };

    const finishWheels = (keep: boolean) => {
        ignoreOpenUntil.current = Date.now() + 500;
        if (keep && draft !== null && openWheels !== null) {
            onTimeChange?.(draft, openWheels);
        } else if (!keep && wasAsleepAtOpen.current) {
            // Opened from no time and Cancelled: it stays none; the page
            // that woke the control for the opening puts itself back.
            onClearTime?.();
        }
        setOpenWheels(null);
        setDraft(null);
    };

    const clearOptionalTime = () => {
        setOpenWheels(null);
        setDraft(null);
        onClearTime?.();
    };

    useEffect(() => {
        if (!startWith12h || didAutoOpen12h.current || time === undefined) return;
        didAutoOpen12h.current = true;
        Keyboard.dismiss();
        wasAsleepAtOpen.current = timeAsleep;
        setDraft({ hour: time.hour, minute: time.minute });
        setOpenWheels('12h');
    }, [startWith12h, time, timeAsleep]);

    // ---- typed input ----

    const onDateTyped = (text: string) => {
        setDateText(text);
        if (text.trim() === '') {
            setDateBad(false);
            return;
        }
        const p = typedDateOf(text, yearOfBirth);
        if (p) {
            setDateBad(false);
            onChange?.(new Date(noonOn(p.year, p.month, p.day)));
        }
    };

    const onDateBlur = () => {
        dateFocused.current = false;
        const p = typedDateOf(dateText, yearOfBirth);
        // Empty or valid: repaint from the spinners' value, no red. Only a
        // non-empty value that isn't a real date goes red.
        if (p || dateText.trim() === '') {
            if (value !== undefined) setDateText(dateTextOf(value));
            setDateBad(false);
        } else setDateBad(true);
    };

    return (
        <View>
            {mode !== 'time' && value !== undefined && (
                <>
                    <Text style={styles.inputLabel}>{dateLabel}</Text>
                    <View style={styles.stepperRow}>
                        <Stepper display={MONTH_NAMES[value.getMonth()]} caption="Month"
                            up={() => adjustMonth(1)} down={() => adjustMonth(-1)} displayStyle={styles.dateDisplay} />
                        <Stepper display={pad2(value.getDate())} caption="Day"
                            up={() => adjustDay(1)} down={() => adjustDay(-1)} displayStyle={styles.dateDisplay} />
                        <Stepper display={String(value.getFullYear())} caption="Year"
                            up={() => adjustYear(1)} down={() => adjustYear(-1)} displayStyle={styles.dateDisplay} />
                    </View>
                    <TextInput
                        style={[styles.typeBox, dateBad && styles.typeBoxBad]}
                        value={dateText}
                        onChangeText={onDateTyped}
                        onFocus={() => { dateFocused.current = true; }}
                        onBlur={onDateBlur}
                        placeholder={yearOfBirth ? 'MM/DD/YYYY' : 'MM/DD/YY'}
                        placeholderTextColor={theme.mutedText}
                        keyboardType="numbers-and-punctuation"
                    />
                    <Text style={styles.hint}>
                        {yearOfBirth
                            ? 'Type the date (MM/DD/YYYY) — all four digits of the year'
                            : 'Type the date (MM/DD/YY) — zeros added for you'}
                    </Text>
                </>
            )}

            {mode !== 'date' && time !== undefined && (
                <>
                    <Text style={styles.inputLabel}>{timeLabel}</Text>
                    <TouchableOpacity
                        style={[styles.typeBox, timeAsleep && styles.rowAsleep]}
                        onPress={() => openSpinner('12h')}
                    >
                        <Text style={[styles.typeBoxText, timeAsleep && styles.typeBoxPlaceholder]}>
                            {paddedTwelveHourTime(time.hour, time.minute)}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.typeBox, timeAsleep && styles.rowAsleep]}
                        onPress={() => openSpinner('24h')}
                    >
                        <Text style={[styles.typeBoxText, timeAsleep && styles.typeBoxPlaceholder]}>
                            {timeAsleep ? 'HH:MM' : twentyFourHourTime(time.hour, time.minute)}
                        </Text>
                    </TouchableOpacity>
                    <Text style={styles.hint}>
                        {timeAsleep
                            ? 'No time set — tap the 12-hour time or the box to set one'
                            : 'Tap the 12-hour time, or the box for the 24-hour clock'}
                    </Text>
                    {optionalTime && timeSet ? (
                        <TouchableOpacity style={styles.noTimeBtn} onPress={clearOptionalTime}>
                            <Text style={styles.noTimeBtnText}>No time</Text>
                        </TouchableOpacity>
                    ) : null}
                    <Cover visible={openWheels !== null}>
                        <View style={[styles.modalOverlay, { paddingBottom: 12 + insets.bottom }]}>
                            <View style={styles.pickerModal}>
                                <Text style={styles.modalTitle}>{timeLabel}</Text>
                                {draft !== null && openWheels === '12h' && (
                                    <View style={styles.timeRow}>
                                        <Stepper display={pad2(twelveHourOf(draft.hour))} caption="Hour"
                                            up={() => turnDraft((t) => ({ ...t, hour: hourStepped(t.hour, 1) }))}
                                            down={() => turnDraft((t) => ({ ...t, hour: hourStepped(t.hour, -1) }))}
                                            displayStyle={styles.timeDisplay} />
                                        <Text style={styles.timeDisplay}>:</Text>
                                        <Stepper display={pad2(draft.minute)} caption="Minute"
                                            up={() => turnDraft((t) => ({ ...t, minute: minuteStepped(t.minute, 1) }))}
                                            down={() => turnDraft((t) => ({ ...t, minute: minuteStepped(t.minute, -1) }))}
                                            displayStyle={styles.timeDisplay} />
                                        <Stepper display={halfOfDay(draft.hour)} caption="AM/PM"
                                            up={() => turnDraft((t) => ({ ...t, hour: halfOfDayToggled(t.hour) }))}
                                            down={() => turnDraft((t) => ({ ...t, hour: halfOfDayToggled(t.hour) }))}
                                            displayStyle={styles.ampmDisplay} />
                                    </View>
                                )}
                                {draft !== null && openWheels === '24h' && (
                                    <View style={styles.digitRow}>
                                        <Stepper
                                            display={String(Math.floor(draft.hour / 10))}
                                            caption=""
                                            up={() => turnDraft((t) => ({ ...t, hour: hourTensStepped(t.hour, 1) }))}
                                            down={() => turnDraft((t) => ({ ...t, hour: hourTensStepped(t.hour, -1) }))}
                                            displayStyle={styles.timeDisplay}
                                        />
                                        <Stepper
                                            display={String(draft.hour % 10)}
                                            caption=""
                                            up={() => turnDraft((t) => ({ ...t, hour: hourOnesStepped(t.hour, 1) }))}
                                            down={() => turnDraft((t) => ({ ...t, hour: hourOnesStepped(t.hour, -1) }))}
                                            displayStyle={styles.timeDisplay}
                                        />
                                        <Text style={styles.timeDisplay}>:</Text>
                                        <Stepper
                                            display={String(Math.floor(draft.minute / 10))}
                                            caption=""
                                            up={() => turnDraft((t) => ({ ...t, minute: minuteTensStepped(t.minute, 1) }))}
                                            down={() => turnDraft((t) => ({ ...t, minute: minuteTensStepped(t.minute, -1) }))}
                                            displayStyle={styles.timeDisplay}
                                        />
                                        <Stepper
                                            display={String(draft.minute % 10)}
                                            caption=""
                                            up={() => turnDraft((t) => ({ ...t, minute: minuteOnesStepped(t.minute, 1) }))}
                                            down={() => turnDraft((t) => ({ ...t, minute: minuteOnesStepped(t.minute, -1) }))}
                                            displayStyle={styles.timeDisplay}
                                        />
                                    </View>
                                )}
                                <View style={styles.modalBtns}>
                                    <TouchableOpacity style={styles.cancelBtn} onPress={() => finishWheels(false)}>
                                        <Text style={styles.cancelBtnText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.doneBtn} onPress={() => finishWheels(true)}>
                                        <Text style={styles.doneBtnText}>Done</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </Cover>
                </>
            )}
        </View>
    );
}

const stepperStyles = (t: Theme) => StyleSheet.create({
    // Look Ahead's circles were 50 with 22pt arrows; #58 sized them down to 34
    // to keep the whole form visible, but Patrick found 34 hard to tap on the
    // phone (#62) — now 40 with 18pt arrows, plus hitSlop above for ~50px of
    // tappable area.
    adjBtn: {
        backgroundColor: t.buttonPrimary,
        width: 40, height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 4,
    },
    adjText: { color: t.buttonPrimaryText, fontSize: 18, fontWeight: '600' },
    caption: { color: t.bodyText, fontSize: 12 },
});

const makeStyles = (t: Theme) => StyleSheet.create({
    inputLabel: { fontSize: 14, color: t.mutedText, marginBottom: 4, marginTop: 8 },
    stepperRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 6 },
    timeRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14, marginBottom: 6 },
    // #3-new: the boxes of the time half dulled while no time is set.
    rowAsleep: { opacity: 0.4 },
    dateDisplay: { fontSize: 20, fontWeight: '600', color: t.bodyText, marginVertical: 2 },
    timeDisplay: { fontSize: 24, fontWeight: '600', color: t.bodyText, marginVertical: 2 },
    ampmDisplay: { fontSize: 18, fontWeight: '600', color: t.bodyText, marginVertical: 5 },
    typeBox: {
        borderWidth: 0.5,
        borderColor: t.cardBorder,
        borderRadius: 8,
        padding: 10,
        fontSize: 16,
        color: t.bodyText,
        marginBottom: 2,
    },
    typeBoxText: { fontSize: 16, color: t.bodyText },
    typeBoxPlaceholder: { color: t.mutedText },
    typeBoxBad: { borderColor: t.buttonDelete, borderWidth: 1.5 },
    hint: { fontSize: 11, color: t.mutedText, marginBottom: 8 },
    noTimeBtn: {
        alignSelf: 'flex-start',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: t.cardBorder,
        backgroundColor: t.chip,
        marginBottom: 8,
    },
    noTimeBtnText: { fontSize: 13, color: t.cardTitle },
    // The wheels sit at the bottom of the screen, and the page above them is
    // left in plain view, not darkened (#150-new). The page still takes no
    // taps while they are open: Cancel or Done puts them away.
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingHorizontal: 12,
    },
    pickerModal: {
        backgroundColor: t.card,
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: t.cardBorder,
        width: '100%',
        // A shadow sets the wheels apart now the page behind is not darkened.
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: -2 },
        elevation: 12,
    },
    modalTitle: { fontSize: 18, fontWeight: '600', color: t.cardTitle, marginBottom: 10 },
    digitRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
        marginVertical: 8,
    },
    modalBtns: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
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
    doneBtn: {
        backgroundColor: t.buttonPrimary,
        padding: 12,
        borderRadius: 8,
        flex: 1,
        alignItems: 'center',
    },
    doneBtnText: { color: t.buttonPrimaryText, fontWeight: '600' },
});
