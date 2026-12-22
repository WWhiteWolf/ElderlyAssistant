// The one list row for Daily and for Weekly through Bucket List.
//
// Daily composes its name (time, visiting page) on the shared list page. The
// other pages still pass the when-line as the subtitle. Buttons and
// hold-to-reorder live here, and the swipe in SwipeDelete, so a later change
// cannot land on one list and miss the other.
//
// A reminder's missed lines (piece 5a) are handed in as `below` and drawn under
// its row, inside the same moving block: a dragged reminder takes them with it,
// and they are never places of their own in the order.

import { useCallback, useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
    GestureDetector,
    useCompetingGestures,
    usePanGesture,
    useTapGesture,
    type PanGestureActiveEvent,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useNewest } from './newest';
import { SwipeDelete } from './SwipeDelete';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import type { ReminderItem } from '../modules/reminder-types';

/** The gap a row keeps beneath itself; its Delete button lines up with it. */
const ROW_GAP = 4;

/** The row's Snooze button, the same on a row and on a live missed line. */
function SnoozeButton({ onPress }: { onPress: () => void }) {
    const styles = makeStyles(useTheme());
    return (
        <TouchableOpacity style={styles.snoozeRowBtn} onPress={onPress}>
            <Text style={styles.snoozeRowBtnText}>Snooze</Text>
        </TouchableOpacity>
    );
}

/** The row's Done button. Only a row shows the tick; a missed line never does. */
function DoneButton({ ticked = false, onPress }: { ticked?: boolean; onPress: () => void }) {
    const styles = makeStyles(useTheme());
    return (
        <TouchableOpacity style={[styles.doneBtn, ticked && styles.doneBtnOn]} onPress={onPress}>
            <Text style={[styles.doneBtnText, ticked && styles.doneBtnTextOn]}>
                {ticked ? '✓' : 'Done?'}
            </Text>
        </TouchableOpacity>
    );
}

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
    onDragStart: (id: string) => void;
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

    const onTapNewest = useNewest(onTap);
    const onDragStartNewest = useNewest(onDragStart);
    const onDragMoveNewest = useNewest(onDragMove);
    const onDragEndNewest = useNewest(onDragEnd);

    const tapJS = useCallback(() => { onTapNewest.current(); }, [onTapNewest]);
    const startJS = useCallback((id: string) => { onDragStartNewest.current(id); }, [onDragStartNewest]);
    const moveJS = useCallback((y: number) => { onDragMoveNewest.current(y); }, [onDragMoveNewest]);
    const endJS = useCallback(() => { onDragEndNewest.current(); }, [onDragEndNewest]);

    const translateY = useSharedValue(0);
    const lifted = useSharedValue(0);
    const slotShiftY = useSharedValue(slotShift);
    useEffect(() => {
        slotShiftY.set(slotShift);
    }, [slotShift, slotShiftY]);

    // The hold-and-slide and the tap, written the hook way of Gesture Handler 3.
    // Each is a settings object kept with useMemo, so the detector is not
    // handed a new one on every draw of the row. Their callbacks run on the
    // animation thread, so each is marked a worklet by hand, since the
    // automatic marking does not reach inside useMemo, and each reaches the
    // page through scheduleOnRN.
    const drag = usePanGesture(useMemo(() => ({
        activateAfterLongPress: 400,
        onActivate: () => {
            'worklet';
            lifted.set(1);
            translateY.set(0);
            scheduleOnRN(startJS, item.id);
        },
        onUpdate: (e: PanGestureActiveEvent) => {
            'worklet';
            translateY.set(e.translationY);
            scheduleOnRN(moveJS, e.absoluteY);
        },
        onFinalize: () => {
            'worklet';
            translateY.set(0);
            lifted.set(0);
            scheduleOnRN(endJS);
        },
    }), [item.id, startJS, moveJS, endJS, translateY, lifted]));
    const tap = useTapGesture(useMemo(() => ({
        onActivate: () => {
            'worklet';
            scheduleOnRN(tapJS);
        },
    }), [tapJS]));
    const gesture = useCompetingGestures(drag, tap);

    const liftedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.get() + slotShiftY.get() }],
        zIndex: lifted.get() ? 20 : 0,
        elevation: lifted.get() ? 8 : 0,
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
            {withButtons && canSnooze ? <SnoozeButton onPress={onSnooze} /> : null}
            {withButtons ? <DoneButton ticked={ticked} onPress={onDone} /> : null}
        </View>
    );

    return (
        <Animated.View style={liftedStyle}>
            {withButtons ? (
                <SwipeDelete rounded gapBelow={ROW_GAP} onDelete={onDelete}>{row}</SwipeDelete>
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
            {onSnooze ? <SnoozeButton onPress={onSnooze} /> : null}
            {onDone ? <DoneButton onPress={onDone} /> : null}
        </View>
    );
    if (!onDelete) return line;
    return <SwipeDelete rounded gapBelow={ROW_GAP} onDelete={onDelete}>{line}</SwipeDelete>;
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        row: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: ROW_GAP,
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
    });
