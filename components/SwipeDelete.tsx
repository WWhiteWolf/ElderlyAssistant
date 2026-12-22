// The one swipe with Delete behind it. The reminder row, the missed line
// and the Log page all swipe through here, so a later change cannot land
// on one and miss the others. Built on ReanimatedSwipeable, the one swipe
// its maker still ships; the older Swipeable is gone from Gesture Handler 3.

import type { ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';

/** The Delete button's width. The button sits this far past the row's edge while the row is closed. */
const DELETE_WIDTH = 80;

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
    return (
        <ReanimatedSwipeable
            renderRightActions={(_progress, translation) => (
                <DeleteButton translation={translation} rounded={rounded} gapBelow={gapBelow} onDelete={onDelete} />
            )}
        >
            {children}
        </ReanimatedSwipeable>
    );
}

/**
 * The swipe draws the Delete button behind the row's right end and leaves it
 * showing while the row is closed, and the rows are see-through. So the
 * button keeps itself out of sight the way the swipe's maker shows: while
 * the row is closed it sits its own width past the row's right edge, where
 * the swipe's frame clips it, and it rides in with the row's edge as the row
 * slides left. `translation` is how far the row has slid, negative leftward.
 */
function DeleteButton({
    translation,
    rounded,
    gapBelow,
    onDelete,
}: {
    translation: SharedValue<number>;
    rounded: boolean;
    gapBelow: number;
    onDelete: () => void;
}) {
    const styles = makeStyles(useTheme());
    const ride = useAnimatedStyle(() => ({
        transform: [{ translateX: Math.max(translation.get(), -DELETE_WIDTH) + DELETE_WIDTH }],
    }));
    return (
        <Animated.View style={ride}>
            <TouchableOpacity
                style={[styles.delete, rounded && styles.deleteRounded, gapBelow > 0 && { marginBottom: gapBelow }]}
                onPress={onDelete}
            >
                <Text style={styles.deleteText}>Delete</Text>
            </TouchableOpacity>
        </Animated.View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        delete: {
            flex: 1,
            backgroundColor: t.buttonDelete,
            justifyContent: 'center',
            alignItems: 'center',
            width: DELETE_WIDTH,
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
