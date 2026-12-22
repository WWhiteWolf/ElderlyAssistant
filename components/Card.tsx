// The one card: the colour, the rounded corners and the thin border that
// every card in the app shares. It knows nothing about where it sits; the
// page says that. `atPageWidth` stands it in from the page's edges, as the
// page-wide cards sit; `gapAbove` gives it the standard gap above; `style`
// places it any other way. A card whose contents reach its corners clips
// them itself, through `style`. The card does not, because on an iPhone a
// view that clips its contents also clips its own shadow, and the pop-up
// frame carries one.

import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';

export function Card({
    atPageWidth = false,
    gapAbove = false,
    style,
    onLayout,
    children,
}: {
    /** Stands the card in from the page's edges, as the page-wide cards sit. */
    atPageWidth?: boolean;
    /** The standard gap above a card that follows nothing that gives it one. */
    gapAbove?: boolean;
    style?: StyleProp<ViewStyle>;
    onLayout?: ViewProps['onLayout'];
    children: ReactNode;
}) {
    const styles = makeStyles(useTheme());
    return (
        <View
            style={[styles.card, atPageWidth && styles.atPageWidth, gapAbove && styles.gapAbove, style]}
            onLayout={onLayout}
        >
            {children}
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        card: {
            backgroundColor: t.card,
            borderRadius: 12,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
        },
        atPageWidth: { marginHorizontal: 12 },
        gapAbove: { marginTop: 12 },
    });
