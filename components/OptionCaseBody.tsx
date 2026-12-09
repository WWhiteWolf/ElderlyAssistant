import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import HolidaysCaseBody from './HolidaysCaseBody';
import { Theme, useTheme } from '../constants/Themes';
import { DAY_NAMES } from '../modules/reminder-items';
import {
    phoneTimeZone,
    whenMissedWordsOf,
    type OptionCase,
    type OptionSettings,
} from '../modules/option-cases';
import type { ReminderKind } from '../modules/reminder-types';
import type { WeeklyTimingCode, WhenMissedCode } from '../scheduler/inputshape';

const ORDINALS: { value: number; label: string }[] = [
    { value: 1, label: '1st' },
    { value: 2, label: '2nd' },
    { value: 3, label: '3rd' },
    { value: 4, label: '4th' },
    { value: -1, label: 'Last' },
];

/** The two questions that moved into Options, held by the form. */
export type SheetAnswers = {
    kind: ReminderKind;
    weeklyTiming: WeeklyTimingCode | undefined;
    onWeeklyTiming: (next: WeeklyTimingCode) => void;
    /** The answers offered, longest first; nothing picked reads as Drop it. */
    whenMissedAnswers: readonly WhenMissedCode[];
    whenMissed: WhenMissedCode | undefined;
    onWhenMissed: (next: WhenMissedCode) => void;
};

export default function OptionCaseBody({
    openCase,
    settings,
    onChange,
    answers,
    onMore,
}: {
    openCase: OptionCase;
    settings: OptionSettings;
    onChange: (next: OptionSettings) => void;
    answers: SheetAnswers;
    onMore: () => void;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const set = (part: Partial<OptionSettings>) => onChange({ ...settings, ...part });
    // Nothing chosen reads as Drop it (Patrick, 179-new).
    const missedShown: WhenMissedCode = answers.whenMissed !== undefined
        && answers.whenMissedAnswers.includes(answers.whenMissed)
        ? answers.whenMissed
        : 'drop';

    return (
        <View style={styles.settingCard}>
            <View style={styles.caseBody}>
                <Text style={styles.hint}>{openCase.body}</Text>
                <TouchableOpacity onPress={onMore}>
                    <Text style={styles.moreLink}>{`More about ${openCase.name}`}</Text>
                </TouchableOpacity>
                {openCase.id === 'holidays' && (
                    <HolidaysCaseBody
                        settings={settings}
                        onChange={onChange}
                        ownDaysOnce={answers.kind === 'appointments'}
                    />
                )}
                {openCase.id === 'timezone' && (
                    <>
                        <OneButton
                            styles={styles}
                            label="Keep this zone"
                            on={!settings.floatsWithPhone}
                            onPress={() => {
                                if (settings.floatsWithPhone) {
                                    set({ floatsWithPhone: false, dueTimeZoneText: phoneTimeZone() });
                                } else {
                                    set({ floatsWithPhone: true, dueTimeZoneText: undefined });
                                }
                            }}
                        />
                        {!settings.floatsWithPhone && (
                            <Text style={styles.zoneName}>{settings.dueTimeZoneText ?? phoneTimeZone()}</Text>
                        )}
                    </>
                )}
                {openCase.id === 'flexible' && (
                    <OneButton
                        styles={styles}
                        label="Flexible"
                        on={answers.weeklyTiming === 'flexible'}
                        onPress={() => answers.onWeeklyTiming(answers.weeklyTiming === 'flexible' ? 'fixed' : 'flexible')}
                    />
                )}
                {openCase.id === 'whenMissed' && (
                    <View style={styles.answerList}>
                        {answers.whenMissedAnswers.map((code) => {
                            const on = missedShown === code;
                            return (
                                <TouchableOpacity
                                    key={code}
                                    style={[styles.answerRow, on && styles.chipOn]}
                                    onPress={() => answers.onWhenMissed(on && code !== 'drop' ? 'drop' : code)}
                                >
                                    <Text style={[styles.answerText, on && styles.chipTextOn]}>
                                        {whenMissedWordsOf(code, answers.kind)}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}
                {openCase.id === 'secondThursday' && (
                    <>
                        <ChipRow
                            styles={styles}
                            options={ORDINALS.map((one) => ({ id: String(one.value), label: one.label }))}
                            value={settings.weekdayOrdinal != null ? String(settings.weekdayOrdinal) : undefined}
                            onChange={(id) => set({ weekdayOrdinal: id != null ? Number(id) : undefined })}
                        />
                        <ChipRow
                            styles={styles}
                            options={DAY_NAMES.map((d, i) => ({ id: String(i), label: d }))}
                            value={settings.ordinalWeekday != null ? String(settings.ordinalWeekday) : undefined}
                            onChange={(id) => set({ ordinalWeekday: id != null ? Number(id) : undefined })}
                        />
                    </>
                )}
                {openCase.id === 'wednesdayAfter' && (
                    <>
                        <ChipRow
                            styles={styles}
                            options={DAY_NAMES.map((d, i) => ({ id: String(i), label: d }))}
                            value={settings.afterWeekday != null ? String(settings.afterWeekday) : undefined}
                            onChange={(id) => set({ afterWeekday: id != null ? Number(id) : undefined })}
                        />
                        <View style={styles.stepRow}>
                            <Text style={styles.settingLabel}>After the</Text>
                            <TouchableOpacity
                                style={styles.stepBtn}
                                onPress={() => set({ afterDayCount: Math.max(1, settings.afterDayCount - 1) })}
                            >
                                <Text style={styles.stepBtnText}>−</Text>
                            </TouchableOpacity>
                            <Text style={styles.stepValue}>{settings.afterDayCount}</Text>
                            <TouchableOpacity
                                style={styles.stepBtn}
                                onPress={() => set({ afterDayCount: Math.min(28, settings.afterDayCount + 1) })}
                            >
                                <Text style={styles.stepBtnText}>+</Text>
                            </TouchableOpacity>
                        </View>
                    </>
                )}
            </View>
        </View>
    );
}

/** One button for the side a person opts into; tapped again, it is off. */
function OneButton({
    styles,
    label,
    on,
    onPress,
}: {
    styles: ReturnType<typeof makeStyles>;
    label: string;
    on: boolean;
    onPress: () => void;
}) {
    return (
        <View style={styles.chipRow}>
            <TouchableOpacity style={[styles.chip, styles.oneButton, on && styles.chipOn]} onPress={onPress}>
                <Text style={[styles.oneButtonText, on && styles.chipTextOn]}>{`${on ? '☑' : '☐'}  ${label}`}</Text>
            </TouchableOpacity>
        </View>
    );
}

function ChipRow<T extends string>({
    styles,
    options,
    value,
    onChange,
}: {
    styles: ReturnType<typeof makeStyles>;
    options: { id: T; label: string }[];
    value?: T;
    onChange: (next: T | undefined) => void;
}) {
    return (
        <View style={styles.chipRow}>
            {options.map((one) => {
                const on = value === one.id;
                return (
                    <TouchableOpacity
                        key={one.id}
                        style={[styles.chip, on && styles.chipOn]}
                        onPress={() => onChange(on ? undefined : one.id)}
                    >
                        <Text style={[styles.chipText, on && styles.chipTextOn]}>{one.label}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        settingCard: {
            backgroundColor: t.card,
            borderRadius: 12,
            marginHorizontal: 12,
            marginTop: 12,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
        },
        caseBody: { padding: 16, gap: 12 },
        hint: { fontSize: 16, color: t.bodyText, lineHeight: 22 },
        settingLabel: { flex: 1, fontSize: 16, color: t.cardTitle, fontWeight: '500' },
        zoneName: { fontSize: 14, color: t.mutedText },
        chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
        chip: {
            paddingVertical: 6,
            paddingHorizontal: 12,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: t.cardBorder,
            backgroundColor: t.chip,
        },
        chipOn: { backgroundColor: t.buttonPrimary, borderColor: t.buttonPrimary },
        chipText: { fontSize: 13, color: t.cardTitle },
        chipTextOn: { color: t.buttonPrimaryText },
        stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
        stepBtn: {
            width: 36,
            height: 36,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: t.headerButton,
            alignItems: 'center',
            justifyContent: 'center',
        },
        stepBtnText: { fontSize: 18, color: t.headerButton, fontWeight: '600' },
        stepValue: { fontSize: 18, color: t.cardTitle, fontWeight: '600', minWidth: 24, textAlign: 'center' },
        moreLink: { fontSize: 15, color: t.headerButton, fontWeight: '600', textDecorationLine: 'underline' },
        oneButton: { paddingVertical: 10, paddingHorizontal: 16 },
        oneButtonText: { fontSize: 16, color: t.cardTitle },
        answerList: { gap: 8 },
        answerRow: {
            paddingVertical: 10,
            paddingHorizontal: 12,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: t.cardBorder,
            backgroundColor: t.chip,
        },
        answerText: { fontSize: 16, color: t.cardTitle },
    });
