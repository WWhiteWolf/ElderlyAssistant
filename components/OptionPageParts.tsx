// The buttons the option pages share: one button to opt into, and a row of
// chips. Each option's own page, and the pages still written out in
// `OptionCaseBody.tsx`, draw them from here.

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Theme, useTheme } from '../constants/Themes';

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

/** A row of chips, at most one lit; the lit one tapped again is off. */
export function ChipRow<T extends string>({
    options,
    value,
    onChange,
}: {
    options: { id: T; label: string }[];
    value?: T;
    onChange: (next: T | undefined) => void;
}) {
    const styles = makeStyles(useTheme());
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
