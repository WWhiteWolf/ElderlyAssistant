// The buttons the option pages share: one button to opt into, a row of
// chips, and the row of weekday chips. Each option's own page draws them from
// here.

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DAY_NAMES } from '../constants/dates';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';

/** One button for the side a person opts into; tapped again, it is off. */
export function OneButton({
    label,
    on,
    onPress,
}: {
    label: string;
    on: boolean;
    onPress: () => void;
}) {
    const styles = makeStyles(useTheme());
    return (
        <View style={styles.chipRow}>
            <TouchableOpacity style={[styles.chip, styles.oneButton, on && styles.chipOn]} onPress={onPress}>
                <Text style={[styles.oneButtonText, on && styles.chipTextOn]}>{`${on ? '☑' : '☐'}  ${label}`}</Text>
            </TouchableOpacity>
        </View>
    );
}

/**
 * A row of chips, each the number an option saves, at most one lit; the lit
 * one tapped again is off.
 */
export function ChipRow({
    options,
    value,
    onChange,
}: {
    options: readonly { value: number; label: string }[];
    value?: number;
    onChange: (next: number | undefined) => void;
}) {
    const styles = makeStyles(useTheme());
    return (
        <View style={styles.chipRow}>
            {options.map((one) => {
                const on = value === one.value;
                return (
                    <TouchableOpacity
                        key={one.value}
                        style={[styles.chip, on && styles.chipOn]}
                        onPress={() => onChange(on ? undefined : one.value)}
                    >
                        <Text style={[styles.chipText, on && styles.chipTextOn]}>{one.label}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const WEEKDAY_CHOICES = DAY_NAMES.map((label, weekday) => ({ value: weekday, label }));

/** The weekdays, Sun to Sat, as a row of chips: the weekday's number, 0 for Sunday, or none. */
export function WeekdayChipRow({
    value,
    onChange,
}: {
    value?: number;
    onChange: (next: number | undefined) => void;
}) {
    return <ChipRow options={WEEKDAY_CHOICES} value={value} onChange={onChange} />;
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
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
        oneButton: { paddingVertical: 10, paddingHorizontal: 16 },
        oneButtonText: { fontSize: 16, color: t.cardTitle },
    });
