// The shared lettering: the small gray label that sits over a box on the
// form and in the pop-ups, and the words a page shows for an empty list.
// Each was written the same in two files before it lived here.

import { StyleSheet, Text } from 'react-native';
import type { ReactNode } from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';

/**
 * The small gray label over a box or a group of choices. On the form it
 * takes `roomAbove`, the gap that separates it from the piece before it.
 */
export function InputLabel({
    roomAbove = false,
    style,
    children,
}: {
    roomAbove?: boolean;
    style?: StyleProp<TextStyle>;
    children: ReactNode;
}) {
    const styles = makeStyles(useTheme());
    return (
        <Text style={[styles.label, roomAbove && styles.labelRoomAbove, style]}>
            {children}
        </Text>
    );
}

/** The words a page shows when its list has nothing in it. */
export function EmptyListWords({ children }: { children: ReactNode }) {
    const styles = makeStyles(useTheme());
    return <Text style={styles.empty}>{children}</Text>;
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        label: { fontSize: 14, color: t.mutedText, marginBottom: 4 },
        labelRoomAbove: { marginTop: 8 },
        empty: {
            fontSize: 16,
            color: t.mutedText,
            textAlign: 'center',
            paddingHorizontal: 24,
            paddingTop: 28,
            lineHeight: 22,
        },
    });
