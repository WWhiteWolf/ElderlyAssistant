import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
    Alert,
    AppState,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addingAndChangingWaits } from '../modules/apple-purchase';
import { HeaderButton, PageFrame } from './PageFrame';
import { MissedLineRow, ReminderItemRow } from './ReminderItemRow';
import SnoozeSelector from './SnoozeSelector';
import { twelveHourTime } from '../constants/dates';
import { PAGE_LABELS, pageLabelFor } from '../constants/page-names';
import { Theme, useTheme } from '../constants/Themes';
import { dayListLine } from '../modules/birth-year';
import { appointmentWarningLines } from '../modules/one-time-to-appointment';
import { placeInList, rowUnderPlace } from '../modules/list-place';
import { DEFAULT_CLOCK_TIMES, readClockTimes } from '../scheduler/clocktimes';
import type { ClockTimes } from '../scheduler/leadmoments';
import {
    dragKindTo,
    dragVisibleTo,
    formatItemWhen,
    FROM_PAGE,
    hasNoDayOf,
    applyReminderChange,
    canSkipNow,
    canSnoozeNow,
    comingUpLineNow,
    doneToday,
    itemNameOf,
    liveMissedDayNow,
    livesOnDailyOf,
    markReminderDone,
    missedLinesNow,
    doneActionCodeOf,
    readReminderItems,
    rowTimeNow,
    snoozeChoicesOf,
    snoozeLineOf,
    skipReminder,
    snoozeReminder,
    snoozeTimeNow,
    sortDailyVisible,
    tickShowsOnRow,
    withoutMissedDays,
    type MissedLine,
    type ReminderItem,
    type ReminderKind,
    type SnoozeChoice,
} from '../modules/reminder-items';

/**
 * What each row shows, by reminder, all worked out at one moment: its Snooze
 * button and line, its tick, and the times its Done and its Snooze are for.
 * A tap hands over the time the row was showing, so a second one before the
 * row is drawn again is for the same time, and changes nothing.
 */
type RowLook = Record<string, {
    canSnooze: boolean;
    line: string | null;
    ticked: boolean;
    doneTime: number | null;
    snoozeTime: number | null;
}>;
type MissedLook = Record<string, MissedLine[]>;
/** The missed day whose line carries Done and Snooze, by reminder (piece 5b). */
type LiveMissedLook = Record<string, number>;
/** The words of the "Coming up" line, by reminder (piece 6). */
type ComingUpLook = Record<string, string>;

/**
 * The reminders whose missed lines this page draws: on Daily every reminder
 * with a day, visitors included; on another page that page's own (piece 5a).
 * The "Coming up" line shows where the missed lines do (piece 6).
 */
function missedOwnersFor(kind: ReminderKind, items: ReminderItem[]): ReminderItem[] {
    if (kind === 'daily') return items.filter((one) => !hasNoDayOf(one.kind));
    return items.filter((one) => one.kind === kind);
}

function visibleFor(kind: ReminderKind, items: ReminderItem[]): ReminderItem[] {
    if (kind === 'daily') return sortDailyVisible(items);
    return items.filter((one) => one.kind === kind);
}

/** A reminder from another page, shown on Daily without buttons. The table says (piece 7). */
function isVisitor(item: ReminderItem): boolean {
    return !livesOnDailyOf(item.kind);
}

function neighborShift(index: number, from: number, to: number, height: number): number {
    if (from < to && index > from && index <= to) return -height;
    if (from > to && index >= to && index < from) return height;
    return 0;
}

function MeasuredRow({
    id,
    onSlot,
    children,
}: {
    id: string;
    onSlot: (id: string, y: number, h: number) => void;
    children: ReactNode;
}) {
    return (
        <View
            collapsable={false}
            onLayout={(event) => {
                const { y, height } = event.nativeEvent.layout;
                onSlot(id, y, height);
            }}
        >
            {children}
        </View>
    );
}

function dailyRowLabel(item: ReminderItem): string {
    const time =
        typeof item.hour === 'number' && typeof item.minute === 'number'
            ? `${twelveHourTime(item.hour, item.minute)} `
            : '';
    if (typeof item.birthYear === 'number') {
        return `${time}${dayListLine(item)}`;
    }
    // A visitor says which page it is from; the table says which are visitors (piece 7).
    const tag = isVisitor(item) ? FROM_PAGE[item.kind] : undefined;
    const from = tag !== undefined ? ` ${tag}` : '';
    return `${time}${item.label}${from}`;
}

export default function CadenceListPage({
    kind,
    returnTo,
}: {
    kind: ReminderKind;
    returnTo: string;
}) {
    const router = useRouter();
    const theme = useTheme();
    const styles = makeStyles(theme);
    const insets = useSafeAreaInsets();
    const [items, setItems] = useState<ReminderItem[]>([]);
    const [listReadFailed, setListReadFailed] = useState(false);
    const [highlightId, setHighlightId] = useState<string | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
    const [dragHoverIndex, setDragHoverIndex] = useState<number | null>(null);
    // The Snooze pop-up's reminder, and the time it was opened for.
    const [snoozeFor, setSnoozeFor] = useState<{ id: string; due: number | null } | null>(null);
    // Settings' morning, midday and evening, which place an early reminder
    // with no time; read again each time the page comes into view.
    const [clockTimes, setClockTimes] = useState<ClockTimes>(DEFAULT_CLOCK_TIMES);

    const itemsRef = useRef(items);
    itemsRef.current = items;
    const visible = visibleFor(kind, items);
    const snoozeTarget = snoozeFor ? items.find((one) => one.id === snoozeFor.id) : undefined;
    const snoozeChoices = snoozeTarget ? snoozeChoicesOf(snoozeTarget) : [];
    const snoozeCanSkip = snoozeFor && snoozeTarget ? canSkipNow(snoozeTarget, snoozeFor.due) : false;
    const visibleRef = useRef(visible);
    visibleRef.current = visible;
    const rowHeights = useRef<Record<string, number>>({});
    const rowSlots = useRef<Record<string, { y: number; h: number }>>({});
    const listFrame = useRef<View>(null);
    const listTop = useRef(0);
    const scrolled = useRef(0);
    const sectionY = useRef(0);
    const dragMeta = useRef<{
        id: string;
        startY: number;
        startIndex: number;
        snapshot: ReminderItem[];
    } | null>(null);
    const dragToIndex = useRef(0);
    const draggingIdRef = useRef<string | null>(null);
    const dragCells = useRef<{ y: number; h: number }[] | null>(null);

    const { highlight } = useLocalSearchParams<{ highlight?: string }>();
    useEffect(() => {
        if (typeof highlight === 'string' && highlight) setHighlightId(highlight);
    }, [highlight]);

    const refreshFromStorage = useCallback(async () => {
        const saved = await readReminderItems();
        if (saved.failed) {
            setListReadFailed(true);
            return;
        }
        setItems(saved.items);
        setListReadFailed(false);
        const times = await readClockTimes(AsyncStorage);
        setClockTimes((before) =>
            JSON.stringify(before) === JSON.stringify(times) ? before : times
        );
    }, []);

    useFocusEffect(
        useCallback(() => {
            void refreshFromStorage();
            const sub = AppState.addEventListener('change', (state) => {
                if (state === 'active') void refreshFromStorage();
            });
            return () => sub.remove();
        }, [refreshFromStorage]),
    );

    // The Snooze button comes when the alert does, and that can happen while
    // this page is open; a tick's time can run out while it is open too. The
    // rows are handed the answers, and the page draws again only when one of
    // them changes.
    const [rowLook, setRowLook] = useState<RowLook>({});
    // The missed lines can change while the page is open too: the next one
    // comes due, or a Done or Snooze lets them go.
    const [missedLook, setMissedLook] = useState<MissedLook>({});
    const [liveMissedLook, setLiveMissedLook] = useState<LiveMissedLook>({});
    // The "Coming up" line comes when an early reminder goes off, and goes
    // with its OK, the next one, or the day itself (piece 6).
    const [comingUpLook, setComingUpLook] = useState<ComingUpLook>({});
    useFocusEffect(
        useCallback(() => {
            const look = () => {
                const next: RowLook = {};
                for (const one of visibleFor(kind, items)) {
                    // A visitor has no tick on Daily, so Done is a word on its row.
                    const visitorDone = kind === 'daily' && isVisitor(one) && doneToday(one);
                    next[one.id] = {
                        canSnooze: canSnoozeNow(one),
                        line: visitorDone ? 'Done' : snoozeLineOf(one),
                        ticked: tickShowsOnRow(one),
                        doneTime: rowTimeNow(one),
                        snoozeTime: snoozeTimeNow(one),
                    };
                }
                setRowLook((before) =>
                    JSON.stringify(before) === JSON.stringify(next) ? before : next
                );
                const missed: MissedLook = {};
                const live: LiveMissedLook = {};
                const comingUp: ComingUpLook = {};
                for (const one of missedOwnersFor(kind, items)) {
                    const coming = comingUpLineNow(one, clockTimes);
                    if (coming !== null) comingUp[one.id] = coming;
                    const lines = missedLinesNow(one);
                    if (lines.length > 0) missed[one.id] = lines;
                    // Only on its own page; on Daily a visitor's line has no
                    // buttons, and a missed Daily's never does.
                    if (lines.length > 0 && one.kind === kind) {
                        const day = liveMissedDayNow(one);
                        if (day !== null) live[one.id] = day;
                    }
                }
                setMissedLook((before) =>
                    JSON.stringify(before) === JSON.stringify(missed) ? before : missed
                );
                setLiveMissedLook((before) =>
                    JSON.stringify(before) === JSON.stringify(live) ? before : live
                );
                setComingUpLook((before) =>
                    JSON.stringify(before) === JSON.stringify(comingUp) ? before : comingUp
                );
            };
            look();
            const timer = setInterval(look, 2000);
            return () => clearInterval(timer);
        }, [items, kind, clockTimes]),
    );

    const writeItems = (patch: (list: ReminderItem[]) => ReminderItem[]) => {
        void addingAndChangingWaits().then((waits) => {
            if (waits) return;
            void applyReminderChange(patch).then(setItems);
        });
    };

    // Done on a row marks the time the row shows; on a live missed line, that
    // missed time, not the next.
    const markDone = (id: string, due: number | null) => {
        void markReminderDone(id, due, 'list').then(() => refreshFromStorage());
    };

    const openSnooze = (id: string) => {
        const look = rowLook[id];
        if (look) setSnoozeFor({ id, due: look.snoozeTime });
    };

    const undoDone = (id: string) => {
        const item = items.find((one) => one.id === id);
        if (!item) return;
        void addingAndChangingWaits().then((waits) => {
            if (waits) return;
            confirmUndo(item);
        });
    };

    const confirmUndo = (item: ReminderItem) => {
        Alert.alert('Un-check Item', `Mark "${item.label}" as not done?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Mark not done',
                onPress: () => {
                    writeItems((list) => list.map((one) => {
                        if (one.id !== item.id) return one;
                        if (
                            doneActionCodeOf(one.kind) === 'advanceDate'
                            && typeof one.priorYear === 'number'
                            && typeof one.priorMonth === 'number'
                            && typeof one.priorDay === 'number'
                        ) {
                            const {
                                completed: _completed,
                                doneAt: _doneAt,
                                priorYear,
                                priorMonth,
                                priorDay,
                                ...rest
                            } = one;
                            void _completed;
                            void _doneAt;
                            return {
                                ...rest,
                                year: priorYear,
                                month: priorMonth,
                                day: priorDay,
                                completed: false,
                            };
                        }
                        return { ...one, completed: false, doneAt: undefined, doneFor: undefined };
                    }));
                },
            },
        ]);
    };

    const chooseSnooze = (choice: SnoozeChoice) => {
        if (!snoozeFor) return;
        const { id, due } = snoozeFor;
        setSnoozeFor(null);
        void snoozeReminder(id, choice, due, 'list').then((result) => {
            if (result === null) {
                void refreshFromStorage();
                return;
            }
            setItems(result.items);
            const line = snoozeLineOf(result.item);
            Alert.alert(
                'Snoozed',
                line === null ? result.item.label : `${result.item.label}\n${line}`,
            );
        });
    };

    // Skip in the Snooze pop-up finishes the live time, as the alert's Skip
    // does, and saves the same stamp (Patrick, 166-new).
    const chooseSkip = () => {
        if (!snoozeFor) return;
        const { id, due } = snoozeFor;
        setSnoozeFor(null);
        void skipReminder(id, due, 'list').then(() => refreshFromStorage());
    };

    const beginDrag = useCallback((id: string, y: number) => {
        const vis = visibleRef.current;
        const startIndex = vis.findIndex((one) => one.id === id);
        if (startIndex < 0) return;
        dragMeta.current = {
            id,
            startY: y,
            startIndex,
            snapshot: itemsRef.current,
        };
        dragToIndex.current = startIndex;
        draggingIdRef.current = id;
        const top = sectionY.current;
        dragCells.current = vis.map((one) => {
            const slot = rowSlots.current[one.id];
            if (!slot) return null;
            return { y: top + slot.y, h: slot.h };
        }).filter((slot): slot is { y: number; h: number } => slot != null);
        if (dragCells.current.length !== vis.length) dragCells.current = null;
        setDraggingId(id);
        setDragFromIndex(startIndex);
        setDragHoverIndex(startIndex);
    }, []);

    const moveDrag = useCallback((y: number) => {
        const meta = dragMeta.current;
        if (!meta) return;
        const cells = dragCells.current;
        let nextIndex: number;
        if (cells) {
            nextIndex = rowUnderPlace(placeInList(y, listTop.current, scrolled.current), cells);
        } else {
            const vis = visibleFor(kind, meta.snapshot);
            if (vis.length === 0) return;
            const avg =
                vis.reduce((sum, one) => sum + (rowHeights.current[one.id] ?? 40), 0) / vis.length;
            nextIndex = Math.max(
                0,
                Math.min(vis.length - 1, meta.startIndex + Math.round((y - meta.startY) / avg)),
            );
        }
        dragToIndex.current = nextIndex;
        setDragHoverIndex((current) => current === nextIndex ? current : nextIndex);
    }, [kind]);

    const endDrag = useCallback(() => {
        const meta = dragMeta.current;
        if (!meta && !draggingIdRef.current) return;
        if (meta) {
            const held = meta;
            const place = dragToIndex.current;
            void addingAndChangingWaits().then((waits) => {
                if (waits) return;
                void applyReminderChange((list) =>
                    kind === 'daily'
                        ? dragVisibleTo(list, held.id, place)
                        : dragKindTo(list, kind, held.id, place)
                ).then((next) => {
                    itemsRef.current = next;
                    setItems(next);
                });
            });
        }
        dragMeta.current = null;
        draggingIdRef.current = null;
        dragCells.current = null;
        setDraggingId(null);
        setDragFromIndex(null);
        setDragHoverIndex(null);
    }, [kind]);

    const deleteEntry = (id: string) => {
        void addingAndChangingWaits().then((waits) => {
            if (waits) return;
            confirmDelete(id);
        });
    };

    // Swiping a reminder's own row deletes the whole reminder, and says so
    // plainly when it has missed lines, so no one takes it for a missed time
    // only (Patrick, #163-new).
    const confirmDelete = (id: string) => {
        const item = items.find((one) => one.id === id);
        const name = item ? itemNameOf(item) : '';
        const hasMissedLines = (missedLook[id]?.length ?? 0) > 0;
        const message = hasMissedLines
            ? `"${name}" will be gone, the whole reminder, not only its missed times.`
            : 'Remove this entry?';
        Alert.alert('Delete', message, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: () => writeItems((list) => list.filter((one) => one.id !== id)),
            },
        ]);
    };

    // Swiping a missed line deletes that missed time only, after asking. The
    // reminder stays, and its log still shows the day as missed (Patrick,
    // #151-new, #163-new). A folded line takes every day in it (#164-new).
    const deleteMissed = (id: string, line: MissedLine) => {
        void addingAndChangingWaits().then((waits) => {
            if (waits) return;
            const item = items.find((one) => one.id === id);
            const name = item ? itemNameOf(item) : '';
            const which = line.days.length === 1
                ? 'Only this missed time is deleted.'
                : `These ${line.days.length} missed times are deleted.`;
            Alert.alert(
                'Delete missed time',
                `"${name}"\n${line.words}\n\n${which} The reminder stays, and its log still shows it as missed.`,
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () => writeItems((list) => list.map((one) =>
                            one.id === id ? withoutMissedDays(one, line.days) : one
                        )),
                    },
                ],
            );
        });
    };

    // A reminder's lines under its row: the "Coming up" line first, then its
    // missed lines, as this page draws them. On its own page each missed line
    // can be swiped away. On Daily only a Daily's own can be; a visitor's are
    // deleted on its own page (Patrick, #163-new), and a tap goes there. The
    // "Coming up" line has no buttons and is not swiped away: the OK on the
    // alert clears it (piece 6).
    // A visitor tapped on Daily opens its own page with its row outlined, the
    // same as a tapped alert does (Patrick, #162-new).
    const openOwnPage = (item: ReminderItem) => {
        router.push({ pathname: `/${item.kind}`, params: { highlight: item.id } } as Href);
    };

    const linesBelowFor = (item: ReminderItem): ReactNode => {
        const lines = missedLook[item.id] ?? [];
        const coming = comingUpLook[item.id];
        if (lines.length === 0 && coming === undefined) return null;
        const label = kind === 'daily' ? dailyRowLabel(item) : itemNameOf(item);
        const ownPage = item.kind === kind;
        const goToOwnPage = ownPage ? undefined : () => openOwnPage(item);
        const liveDay = liveMissedLook[item.id];
        const comingLine = coming === undefined ? null : (
            <MissedLineRow
                key={`${item.id}-coming-up`}
                label={label}
                words={coming}
                onTap={goToOwnPage}
            />
        );
        return [comingLine, ...lines.map((line) => {
            // The live one is a line of its own, never the folded line.
            const live = ownPage && liveDay !== undefined
                && line.days.length === 1 && line.days[0] === liveDay;
            const snoozable = live && (rowLook[item.id]?.canSnooze ?? false);
            return (
                <MissedLineRow
                    key={`${item.id}-missed-${line.days[0]}`}
                    label={label}
                    words={line.words}
                    onTap={goToOwnPage}
                    onDelete={ownPage ? () => deleteMissed(item.id, line) : undefined}
                    onDone={live ? () => markDone(item.id, liveDay) : undefined}
                    onSnooze={snoozable ? () => openSnooze(item.id) : undefined}
                />
            );
        })];
    };

    // On Daily, a reminder with missed lines or a "Coming up" line that has no
    // row today still shows them, under the list and outside the order.
    const visibleIds = new Set(visible.map((one) => one.id));
    const missedWithoutRow = items.filter((one) => !visibleIds.has(one.id)
        && ((missedLook[one.id]?.length ?? 0) > 0 || comingUpLook[one.id] !== undefined));

    return (
        <GestureHandlerRootView style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={
                    <View style={styles.header}>
                        <HeaderButton
                            onPress={() => {
                                if (router.canDismiss()) router.dismissAll();
                                router.replace('/home');
                            }}
                        >
                            <Text style={styles.headerBtnText}>Home</Text>
                        </HeaderButton>
                        <Text style={styles.title}>{pageLabelFor(kind)}</Text>
                        <View style={styles.headerRight}>
                            <HeaderButton
                                onPress={() => {
                                    router.push({ pathname: '/log', params: { kind, returnTo } } as Href);
                                }}
                            >
                                <Text style={styles.headerBtnText}>{PAGE_LABELS.log}</Text>
                            </HeaderButton>
                            <HeaderButton
                                onPress={() => {
                                    void addingAndChangingWaits().then((waits) => {
                                        if (waits) return;
                                        router.push({ pathname: '/item-edit', params: { kind, returnTo } } as Href);
                                    });
                                }}
                            >
                                <Text style={styles.headerBtnText}>+ Add</Text>
                            </HeaderButton>
                        </View>
                    </View>
                }
            >
            <View
                ref={listFrame}
                style={styles.scroll}
                onLayout={() => {
                    listFrame.current?.measureInWindow((_x, y) => {
                        listTop.current = y;
                    });
                }}
            >
            <ScrollView
                style={[styles.scroll, Platform.OS === 'android' ? null : { marginBottom: insets.bottom }]}
                contentContainerStyle={{ paddingBottom: 56 }}
                scrollEnabled={!draggingId}
                scrollEventThrottle={16}
                directionalLockEnabled
                onScroll={(event) => {
                    scrolled.current = event.nativeEvent.contentOffset.y;
                }}
            >
                <View
                    style={styles.section}
                    onLayout={(event) => {
                        sectionY.current = event.nativeEvent.layout.y;
                    }}
                >
                    {listReadFailed ? (
                        <View style={styles.readFailure}>
                            <Text style={styles.readFailureTitle}>Daily Reminders could not read your saved reminders.</Text>
                            <Text style={styles.readFailureText}>
                                Your reminders already on this phone were left alone. Close Daily Reminders and reopen it.
                                If this warning is still here, tap Feedback.
                            </Text>
                            <TouchableOpacity
                                style={styles.readFailureButton}
                                onPress={() => {
                                    router.push({
                                        pathname: '/settings',
                                        params: { openFeedback: '1' },
                                    } as Href);
                                }}
                            >
                                <Text style={styles.readFailureButtonText}>Feedback</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <>
                            <Text style={styles.hintText}>Hold and slide to reorder · Tap to edit · Swipe to delete</Text>
                            {visible.map((item, index) => (
                                <MeasuredRow
                                    key={item.id}
                                    id={item.id}
                                    onSlot={(id, y, h) => {
                                        rowSlots.current[id] = { y, h };
                                        rowHeights.current[id] = h;
                                    }}
                                >
                                    <ReminderItemRow
                                        item={item}
                                        highlighted={highlightId === item.id}
                                        dragging={draggingId === item.id}
                                        slotShift={
                                            draggingId != null
                                            && item.id !== draggingId
                                            && dragFromIndex != null
                                            && dragHoverIndex != null
                                                ? neighborShift(
                                                    index,
                                                    dragFromIndex,
                                                    dragHoverIndex,
                                                    rowHeights.current[draggingId] ?? 40,
                                                )
                                                : 0
                                        }
                                        label={kind === 'daily' ? dailyRowLabel(item) : itemNameOf(item)}
                                        subtitle={kind === 'daily' ? undefined : formatItemWhen(item)}
                                        // While a missed line holds the live time, its
                                        // Snooze is on that line; the row waits (#163-new).
                                        canSnooze={(rowLook[item.id]?.canSnooze ?? false) && liveMissedLook[item.id] === undefined}
                                        snoozeLine={rowLook[item.id]?.line ?? null}
                                        warningLines={kind === 'appointments' ? appointmentWarningLines(item) : []}
                                        ticked={rowLook[item.id]?.ticked ?? false}
                                        withButtons={kind !== 'daily' || !isVisitor(item)}
                                        onTap={() => {
                                            if (highlightId === item.id) {
                                                setHighlightId(null);
                                                return;
                                            }
                                            if (kind === 'daily' && isVisitor(item)) {
                                                openOwnPage(item);
                                                return;
                                            }
                                            void addingAndChangingWaits().then((waits) => {
                                                if (waits) return;
                                                router.push({ pathname: '/item-edit', params: { id: item.id, kind: item.kind, returnTo } } as Href);
                                            });
                                        }}
                                        onDragStart={beginDrag}
                                        onDragMove={moveDrag}
                                        onDragEnd={endDrag}
                                        onSnooze={() => openSnooze(item.id)}
                                        onDone={() => {
                                            const look = rowLook[item.id];
                                            if (!look) return;
                                            if (look.ticked) undoDone(item.id);
                                            else markDone(item.id, look.doneTime);
                                        }}
                                        onDelete={() => deleteEntry(item.id)}
                                        below={linesBelowFor(item)}
                                    />
                                </MeasuredRow>
                            ))}
                            {missedWithoutRow.map((item) => (
                                <View key={`${item.id}-missed`}>{linesBelowFor(item)}</View>
                            ))}
                        </>
                    )}
                </View>
            </ScrollView>
            </View>
            </PageFrame>

            <SnoozeSelector
                visible={snoozeFor !== null}
                itemLabel={snoozeTarget?.label ?? ''}
                choices={snoozeChoices}
                onChoose={chooseSnooze}
                onSkip={snoozeCanSkip ? chooseSkip : undefined}
                onCancel={() => setSnoozeFor(null)}
            />
        </GestureHandlerRootView>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        header: {
            paddingTop: 20,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            paddingBottom: 8,
        },
        title: {
            fontSize: 24,
            fontWeight: '500',
            color: t.titleText,
            fontStyle: 'italic',
            fontFamily: 'Georgia',
            flex: 1,
            textAlign: 'center',
        },
        headerBtnText: { color: t.headerButton, fontSize: 13, fontWeight: '600' },
        headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
        scroll: { flex: 1 },
        section: {
            backgroundColor: t.card,
            borderRadius: 12,
            padding: 10,
            margin: 12,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
        },
        hintText: { fontSize: 11, color: t.mutedText, marginTop: 2, marginBottom: 8 },
        readFailure: {
            paddingHorizontal: 6,
            paddingVertical: 8,
        },
        readFailureTitle: {
            color: t.cardTitle,
            fontSize: 18,
            fontWeight: '600',
            textAlign: 'center',
        },
        readFailureText: {
            color: t.bodyText,
            fontSize: 15,
            lineHeight: 21,
            marginTop: 10,
            textAlign: 'center',
        },
        readFailureButton: {
            alignItems: 'center',
            backgroundColor: t.buttonPrimary,
            borderRadius: 8,
            marginTop: 14,
            paddingVertical: 12,
        },
        readFailureButtonText: {
            color: t.buttonPrimaryText,
            fontSize: 16,
            fontWeight: '600',
        },
    });
