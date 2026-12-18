// The one list row for Daily and for Weekly through Bucket List.
//
// Daily composes its name (time, visiting page) on the shared list page. The
// other pages still pass the when-line as the subtitle. Buttons, swipe, and
// hold-to-reorder live here so a later change cannot land on one list and miss
// the other.
//
// A reminder's missed lines (piece 5a) are handed in as `below` and drawn under
// its row, inside the same moving block: a dragged reminder takes them with it,
// and they are never places of their own in the order.

import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import type { ReminderItem } from '../modules/reminder-types';

export function ReminderItemRow({
    item,
    highlighted,
    dragging,
    slotShift,
    label,
    subtitle,
    canSnooze,
    snoozeLine,
    warningLines = [],
    ticked,
    onTap,
    onDragStart,
    onDragMove,
    onDragEnd,
    onSnooze,
    onDone,
    onDelete,
    withButtons = true,
    below,
}: {
    item: ReminderItem;
    highlighted: boolean;
    dragging: boolean;
    slotShift: number;
    label: string;
    subtitle?: string;
    /** The alert has come and is there to snooze. The page keeps this current. */
    canSnooze: boolean;
    snoozeLine: string | null;
    /** Lines saying a time or date was filled in for it (#161-new). */
    warningLines?: string[];
    /** The Done tick shows. The tree says so, and the page keeps this current. */
    ticked: boolean;
    onTap: () => void;
    onDragStart: (id: string, y: number) => void;
    onDragMove: (y: number) => void;
    onDragEnd: () => void;
    onSnooze: () => void;
    onDone: () => void;
    onDelete: () => void;
    withButtons?: boolean;
    /** The reminder's missed lines, drawn under the row and moved with it. */
    below?: ReactNode;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);

    const onTapRef = useRef(onTap);
    onTapRef.current = onTap;
    const onDragStartRef = useRef(onDragStart);
    onDragStartRef.current = onDragStart;
    const onDragMoveRef = useRef(onDragMove);
    onDragMoveRef.current = onDragMove;
    const onDragEndRef = useRef(onDragEnd);
    onDragEndRef.current = onDragEnd;

    const tapJS = useCallback(() => { onTapRef.current(); }, []);
    const startJS = useCallback((id: string, y: number) => { onDragStartRef.current(id, y); }, []);
    const moveJS = useCallback((y: number) => { onDragMoveRef.current(y); }, []);
    const endJS = useCallback(() => { onDragEndRef.current(); }, []);

    const translateY = useSharedValue(0);
    const lifted = useSharedValue(0);
    const slotShiftY = useSharedValue(slotShift);
    useEffect(() => {
        slotShiftY.value = slotShift;
    }, [slotShift, slotShiftY]);

    const gesture = useMemo(() => {
        const drag = Gesture.Pan()
            .activateAfterLongPress(400)
            .onStart((e) => {
                lifted.value = 1;
                translateY.value = 0;
                runOnJS(startJS)(item.id, e.absoluteY);
            })
            .onUpdate((e) => {
                translateY.value = e.translationY;
                runOnJS(moveJS)(e.absoluteY);
            })
            .onFinalize(() => {
                translateY.value = 0;
                lifted.value = 0;
                runOnJS(endJS)();
            });
        const tap = Gesture.Tap().onEnd(() => {
            runOnJS(tapJS)();
        });
        return Gesture.Race(drag, tap);
    }, [item.id, startJS, moveJS, endJS, tapJS, translateY, lifted]);

    const liftedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.value + slotShiftY.value }],
        zIndex: lifted.value ? 20 : 0,
        elevation: lifted.value ? 8 : 0,
    }));

    const row = (
        <View style={[styles.row, dragging && styles.rowSelected, highlighted && styles.rowHighlighted]}>
            <GestureDetector gesture={gesture}>
                <View style={styles.labelArea}>
                    <Text style={styles.itemLabel}>{label}</Text>
                    {subtitle != null && subtitle !== '' && (
                        <Text style={styles.itemSub}>{subtitle}</Text>
                    )}
                    {snoozeLine != null && (
                        <Text style={styles.snoozedNote}>{snoozeLine}</Text>
                    )}
                    {warningLines.map((line) => (
                        <Text key={line} style={styles.snoozedNote}>{line}</Text>
                    ))}
                </View>
            </GestureDetector>
            {withButtons && canSnooze ? (
            <TouchableOpacity style={styles.snoozeRowBtn} onPress={onSnooze}>
                <Text style={styles.snoozeRowBtnText}>Snooze</Text>
            </TouchableOpacity>
            ) : null}
            {withButtons ? (
            <TouchableOpacity
                style={[styles.doneBtn, ticked && styles.doneBtnOn]}
                onPress={onDone}
            >
                <Text style={[styles.doneBtnText, ticked && styles.doneBtnTextOn]}>
                    {ticked ? '✓' : 'Done?'}
                </Text>
            </TouchableOpacity>
            ) : null}
        </View>
    );

    return (
        <Animated.View style={liftedStyle}>
            {withButtons ? (
                <Swipeable
                    renderRightActions={() => (
                        <TouchableOpacity style={styles.swipeDelete} onPress={onDelete}>
                            <Text style={styles.swipeDeleteText}>Delete</Text>
                        </TouchableOpacity>
                    )}
                >
                    {row}
                </Swipeable>
            ) : row}
            {below}
        </Animated.View>
    );
}

/**
 * One missed line (piece 5a): the reminder's name, and under it the bold red
 * "Missed Mon Dec 7", or the folded line's words. When `onDelete` is given it
 * can be swiped away; the page asks first. On its own page, while the missed
 * time is still live, it carries Done, and Snooze when the alert is there to
 * snooze (piece 5b, #163-new); otherwise it has no buttons.
 */
export function MissedLineRow({
    label,
    words,
    onTap,
    onDelete,
    onDone,
    onSnooze,
}: {
    label: string;
    words: string;
    onTap?: () => void;
    onDelete?: () => void;
    onDone?: () => void;
    onSnooze?: () => void;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const line = (
        <View style={styles.row}>
            <TouchableOpacity
                style={styles.labelArea}
                activeOpacity={onTap ? 0.6 : 1}
                disabled={!onTap}
                onPress={onTap}
            >
                <Text style={styles.itemLabel}>{label}</Text>
                <Text style={styles.missedNote}>{words}</Text>
            </TouchableOpacity>
            {onSnooze ? (
                <TouchableOpacity style={styles.snoozeRowBtn} onPress={onSnooze}>
                    <Text style={styles.snoozeRowBtnText}>Snooze</Text>
                </TouchableOpacity>
            ) : null}
            {onDone ? (
                <TouchableOpacity style={styles.doneBtn} onPress={onDone}>
                    <Text style={styles.doneBtnText}>Done?</Text>
                </TouchableOpacity>
            ) : null}
        </View>
    );
    if (!onDelete) return line;
    return (
        <Swipeable
            renderRightActions={() => (
                <TouchableOpacity style={styles.swipeDelete} onPress={onDelete}>
                    <Text style={styles.swipeDeleteText}>Delete</Text>
                </TouchableOpacity>
            )}
        >
            {line}
        </Swipeable>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        row: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 4,
            borderWidth: 2,
            borderColor: 'transparent',
            paddingVertical: 2,
        },
        rowHighlighted: {
            borderRadius: 8,
            borderColor: t.rowReminderBorder,
        },
        labelArea: { flex: 1, marginRight: 6 },
        itemLabel: { fontSize: 16, color: t.bodyText, fontWeight: '500' },
        itemSub: { fontSize: 13, color: t.mutedText, marginTop: 1 },
        rowSelected: {
            backgroundColor: t.rowSelected,
            borderRadius: 8,
        },
        snoozedNote: { fontSize: 12, color: t.delay, fontWeight: '600', marginTop: 1 },
        missedNote: { fontSize: 13, color: t.missed, fontWeight: '700', marginTop: 1 },
        snoozeRowBtn: {
            backgroundColor: t.delay,
            paddingVertical: 5,
            paddingHorizontal: 8,
            borderRadius: 8,
            marginRight: 6,
        },
        snoozeRowBtnText: { color: t.delayText, fontSize: 13, fontWeight: '600' },
        doneBtn: {
            backgroundColor: t.buttonPrimary,
            paddingVertical: 5,
            paddingHorizontal: 10,
            borderRadius: 8,
        },
        doneBtnOn: { backgroundColor: t.buttonDone },
        doneBtnText: { color: t.buttonPrimaryText, fontWeight: '600', fontSize: 13 },
        doneBtnTextOn: { color: t.buttonDoneText },
        swipeDelete: {
            backgroundColor: t.buttonDelete,
            justifyContent: 'center',
            alignItems: 'center',
            width: 80,
            borderRadius: 10,
            marginBottom: 4,
        },
        swipeDeleteText: {
            color: t.buttonDeleteText,
            fontWeight: '600',
            fontSize: 15,
        },
    });
