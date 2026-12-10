import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import HolidaysCaseBody from './HolidaysCaseBody';
import { ChipRow } from './OptionPageParts';
import { Theme, useTheme } from '../constants/Themes';
import { DAY_NAMES } from '../modules/reminder-items';
import { type OptionCase, type OptionSettings } from '../modules/option-cases';
import { listedValueOf, type OptionValues } from '../modules/options/all-options';
import { OPTION_PAGE_BY_ID } from '../modules/options/all-option-pages';
import type { ReminderKind } from '../modules/reminder-types';

const ORDINALS: { value: number; label: string }[] = [
    { value: 1, label: '1st' },
    { value: 2, label: '2nd' },
    { value: 3, label: '3rd' },
    { value: 4, label: '4th' },
    { value: -1, label: 'Last' },
];

export default function OptionCaseBody({
    openCase,
    settings,
    onChange,
    values,
    onValuesChange,
    kind,
    onMore,
}: {
    openCase: OptionCase;
    settings: OptionSettings;
    onChange: (next: OptionSettings) => void;
    /** The one value store, for the options moved into folders of their own. */
    values: OptionValues;
    onValuesChange: (next: OptionValues) => void;
    /** The kind of the reminder being edited. */
    kind: ReminderKind;
    onMore: () => void;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const set = (part: Partial<OptionSettings>) => onChange({ ...settings, ...part });
    // The open option's own page, when it is on the option list. The blocks
    // below are for the options not yet moved.
    const ListedPage = OPTION_PAGE_BY_ID[openCase.id];

    return (
        <View style={styles.settingCard}>
            <View style={styles.caseBody}>
                <Text style={styles.hint}>{openCase.body}</Text>
                <TouchableOpacity onPress={onMore}>
                    <Text style={styles.moreLink}>{`More about ${openCase.name}`}</Text>
                </TouchableOpacity>
                {ListedPage && (
                    <ListedPage
                        value={listedValueOf(values, openCase.id)}
                        onChange={(next) => onValuesChange({ ...values, [openCase.id]: next })}
                        kind={kind}
                    />
                )}
                {openCase.id === 'holidays' && (
                    <HolidaysCaseBody
                        settings={settings}
                        onChange={onChange}
                        ownDaysOnce={kind === 'appointments'}
                    />
                )}
                {openCase.id === 'secondThursday' && (
                    <>
                        <ChipRow
                            options={ORDINALS.map((one) => ({ id: String(one.value), label: one.label }))}
                            value={settings.weekdayOrdinal != null ? String(settings.weekdayOrdinal) : undefined}
                            onChange={(id) => set({ weekdayOrdinal: id != null ? Number(id) : undefined })}
                        />
                        <ChipRow
                            options={DAY_NAMES.map((d, i) => ({ id: String(i), label: d }))}
                            value={settings.ordinalWeekday != null ? String(settings.ordinalWeekday) : undefined}
                            onChange={(id) => set({ ordinalWeekday: id != null ? Number(id) : undefined })}
                        />
                    </>
                )}
                {openCase.id === 'wednesdayAfter' && (
                    <>
                        <ChipRow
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
    });
