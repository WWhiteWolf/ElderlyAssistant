// The shared lettering: the small gray label that sits over a box on the
// form and in the pop-ups, the words a page shows for an empty list, the
// plain sentence of a pop-up that asks before something is done, and the
// underlined words a person taps as a link. Each is written here once, for
// every file that shows it.

import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import type { ReactNode } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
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

/** A plain sentence in a pop-up that asks before something is done. */
export function PopupWords({ children }: { children: ReactNode }) {
    const styles = makeStyles(useTheme());
    return <Text style={styles.popupWords}>{children}</Text>;
}

/**
 * Underlined words a person taps as a link: to the Guide, to more about an
 * option, to the box that changes a date. `style` places it; the look stays
 * here.
 */
export function LinkWords({
    onPress,
    style,
    children,
}: {
    onPress: () => void;
    style?: StyleProp<ViewStyle>;
    children: ReactNode;
}) {
    const styles = makeStyles(useTheme());
    return (
        <TouchableOpacity style={style} onPress={onPress}>
            <Text style={styles.link}>{children}</Text>
        </TouchableOpacity>
    );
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
        popupWords: { fontSize: 15, color: t.bodyText, marginBottom: 8 },
        link: { fontSize: 15, color: t.link, fontWeight: '600', textDecorationLine: 'underline' },
    });
