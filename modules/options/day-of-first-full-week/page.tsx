// Day of First Full Week: its page on the Options sheet (Options made
// plug-in, Step 3). The weekday, then the day of the month it comes after.

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChipRow } from '../../../components/OptionPageParts';
import { DAY_NAMES } from '../../../constants/day-names';
import { Theme, useTheme } from '../../../constants/Themes';
import type { OptionPageProps } from '../option-shape';
import { AFTER_DAY_LIMITS, type DayOfFirstFullWeekValue } from './meaning';

export default function DayOfFirstFullWeekPage({ value, onChange }: OptionPageProps<DayOfFirstFullWeekValue>) {
    const styles = makeStyles(useTheme());
    const setDay = (afterDayCount: number) => onChange({ ...value, afterDayCount });
    return (
        <>
            <ChipRow
                options={DAY_NAMES.map((d, i) => ({ id: String(i), label: d }))}
                value={value.afterWeekday != null ? String(value.afterWeekday) : undefined}
                onChange={(id) => onChange({ ...value, afterWeekday: id != null ? Number(id) : undefined })}
            />
            <View style={styles.stepRow}>
                <Text style={styles.settingLabel}>After the</Text>
                <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => setDay(Math.max(AFTER_DAY_LIMITS.lowest, value.afterDayCount - 1))}
                >
                    <Text style={styles.stepBtnText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.stepValue}>{value.afterDayCount}</Text>
                <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => setDay(Math.min(AFTER_DAY_LIMITS.highest, value.afterDayCount + 1))}
                >
                    <Text style={styles.stepBtnText}>+</Text>
                </TouchableOpacity>
            </View>
        </>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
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
    });
