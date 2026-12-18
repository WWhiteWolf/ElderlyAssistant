// The one swipe with Delete behind it. The reminder row, the missed line
// and the Log page all swipe through here, so a later change cannot land
// on one and miss the others. Built on ReanimatedSwipeable; the old
// Swipeable is retired by its maker and goes away with a later Expo step.

import type { ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';

/**
 * What the swipe uncovers is the Delete button. `rounded` gives it a row's
 * corners; inside a card it stays square and full. A row that keeps a gap
 * beneath itself hands the same gap in as `gapBelow`, so the button lines
 * up with the row it belongs to.
 */
export function SwipeDelete({
    onDelete,
    rounded = false,
    gapBelow = 0,
    children,
}: {
    onDelete: () => void;
    rounded?: boolean;
    gapBelow?: number;
    children: ReactNode;
}) {
    const styles = makeStyles(useTheme());
    return (
        <ReanimatedSwipeable
            renderRightActions={() => (
                <TouchableOpacity
                    style={[styles.delete, rounded && styles.deleteRounded, gapBelow > 0 && { marginBottom: gapBelow }]}
                    onPress={onDelete}
                >
                    <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
            )}
        >
            {children}
        </ReanimatedSwipeable>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        delete: {
            backgroundColor: t.buttonDelete,
            justifyContent: 'center',
            alignItems: 'center',
            width: 80,
        },
        deleteRounded: {
            borderRadius: 10,
        },
        deleteText: {
            color: t.buttonDeleteText,
            fontWeight: '600',
            fontSize: 15,
        },
    });
