// If it is missed: its page on the Options sheet (Options made plug-in,
// Step 2). The four answers, longest first; nothing picked reads as Drop it
// (Patrick, 179-new).

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../../constants/Themes';
import { Theme } from '../../../constants/theme-colors';
import type { WhenMissedCode } from '../../../scheduler/inputshape';
import type { OptionPageProps } from '../option-shape';
import { WHEN_MISSED_ANSWERS, whenMissedWordsOf, type WhenMissedValue } from './meaning';

export default function WhenMissedPage({ value, onChange, kindFacts }: OptionPageProps<WhenMissedValue>) {
    const styles = makeStyles(useTheme());
    const shown: WhenMissedCode = value ?? 'drop';
    return (
        <View style={styles.answerList}>
            {WHEN_MISSED_ANSWERS.map((code) => {
                const on = shown === code;
                return (
                    <TouchableOpacity
                        key={code}
                        style={[styles.answerRow, on && styles.answerRowOn]}
                        onPress={() => onChange(on && code !== 'drop' ? 'drop' : code)}
                    >
                        <Text style={[styles.answerText, on && styles.answerTextOn]}>
                            {whenMissedWordsOf(code, kindFacts.missedLineLasts)}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        answerList: { gap: 8 },
        answerRow: {
            paddingVertical: 10,
            paddingHorizontal: 12,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: t.cardBorder,
            backgroundColor: t.chip,
        },
        answerRowOn: { backgroundColor: t.buttonPrimary, borderColor: t.buttonPrimary },
        answerText: { fontSize: 16, color: t.cardTitle },
        answerTextOn: { color: t.buttonPrimaryText },
    });
