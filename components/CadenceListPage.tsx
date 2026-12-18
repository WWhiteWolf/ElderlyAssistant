import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
    Alert,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addingAndChangingWaits } from '../modules/apple-purchase';
import { HeaderButton, HomeButton, PageFrame, PageHeader } from './PageFrame';
import { useNewest } from './newest';
import { MissedLineRow, ReminderItemRow } from './ReminderItemRow';
import { RemindersUnread, useReadWhenSeen, useSavedReminders } from './SavedReminders';
import SnoozeSelector from './SnoozeSelector';
import { PAGE_LABELS, pageLabelFor } from '../constants/page-names';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import { appointmentWarningLines } from '../modules/one-time-to-appointment';
import { placeInList, rowUnderPlace } from '../modules/list-place';
import { ownPageOf } from '../modules/own-page';
import { dailyRowLabel, formatItemWhen } from '../modules/row-lines';
import { phoneStorage } from '../modules/phone-storage';
import { DEFAULT_CLOCK_TIMES, readClockTimes } from '../scheduler/clocktimes';
import type { ClockTimes } from '../scheduler/leadmoments';
import {
    dragKindTo,
    dragVisibleTo,
    applyReminderChange,
    deleteMissedTimes,
    deleteReminder,
    canSkipNow,
    markReminderDone,
    markReminderNotDone,
    rowsShownNow,
    snoozeChoicesOf,
    skipReminder,
    snoozeReminder,
    sortDailyVisible,
    type RowShown,
} from '../modules/reminder-items';
import { hasNoDayOf, itemNameOf } from '../scheduler/translators/translate';
import type { PushBackChoice } from '../scheduler/banneractions';
import type { MissedLine } from '../scheduler/missed-lines';
import type { ReminderItem, ReminderKind } from '../modules/reminder-types';

/**
 * What each row shows, by reminder, all worked out at one moment by the
 * engine (piece 5), with the page's own when-line added. A tap hands over the
 * time the row was showing, so a second one before the row is drawn again is
 * for the same time, and changes nothing.
 */
type Look = Record<string, RowShown & { when: string }>;

/**
 * How this page draws its list, worked out from its kind once: which rows it
 * shows, whose missed and "Coming up" lines it draws, what a row is called,
 * the line that says when it is, and where a finished drag lands. Daily is
 * the shared page; every other page shows its own kind.
 */
interface PageWay {
    /** The rows the page shows, in its order. */
    rows: (items: ReminderItem[]) => ReminderItem[];
    /**
     * The reminders whose missed and "Coming up" lines it draws: on Daily
     * every reminder with a day, visitors included; elsewhere its own
     * (pieces 5a and 6).
     */
    lineOwners: (items: ReminderItem[]) => ReminderItem[];
    /** The row's name. Daily's carries the time and the visiting page in it. */
    labelOf: (item: ReminderItem) => string;
    /** The line under the name that says when it is. Daily's rows carry it in the label instead. */
    whenLineOf: (item: ReminderItem) => string;
    /** The saved list with a finished drag set back into it. */
    dragTo: (items: ReminderItem[], fromId: string, toIndex: number) => ReminderItem[];
}

function pageWayOf(kind: ReminderKind): PageWay {
    if (kind === 'daily') {
        return {
            rows: sortDailyVisible,
            lineOwners: (items) => items.filter((one) => !hasNoDayOf(one.kind)),
            labelOf: dailyRowLabel,
            whenLineOf: () => '',
            dragTo: dragVisibleTo,
        };
    }
    const own = (items: ReminderItem[]) => items.filter((one) => one.kind === kind);
    return {
        rows: own,
        lineOwners: own,
        labelOf: itemNameOf,
        whenLineOf: formatItemWhen,
        dragTo: (items, fromId, toIndex) => dragKindTo(items, kind, fromId, toIndex),
    };
}

/**
 * A row from another page: its kind is not the page's. Only Daily has any,
 * and there a visitor's row has no buttons, and a tap opens its own page
 * (piece 7, #162-new).
 */
function isVisitor(page: ReminderKind, item: ReminderItem): boolean {
    return item.kind !== page;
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
    const saved = useSavedReminders();
    const items = useMemo(() => (saved === null || saved.failed ? [] : saved.items), [saved]);
    const way = useMemo(() => pageWayOf(kind), [kind]);
    const [highlightId, setHighlightId] = useState<string | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
    const [dragHoverIndex, setDragHoverIndex] = useState<number | null>(null);
    // The Snooze pop-up's reminder, and the time it was opened for.
    const [snoozeFor, setSnoozeFor] = useState<{ id: string; due: number | null } | null>(null);
    // Settings' morning, midday and evening, which place an early reminder
    // with no time; read again each time the page comes into view.
    const [clockTimes, setClockTimes] = useState<ClockTimes>(DEFAULT_CLOCK_TIMES);

    const visible = way.rows(items);
    const snoozeTarget = snoozeFor ? items.find((one) => one.id === snoozeFor.id) : undefined;
    const snoozeChoices = snoozeTarget ? snoozeChoicesOf(snoozeTarget) : [];
    const snoozeCanSkip = snoozeFor && snoozeTarget ? canSkipNow(snoozeTarget, snoozeFor.due) : false;
    const visibleRef = useNewest(visible);
    const rowSlots = useRef<Record<string, { y: number; h: number }>>({});
    const listFrame = useRef<View>(null);
    const listTop = useRef(0);
    const scrolled = useRef(0);
    const sectionY = useRef(0);
    const dragMeta = useRef<{ id: string } | null>(null);
    const dragToIndex = useRef(0);
    const draggingIdRef = useRef<string | null>(null);
    const dragCells = useRef<{ y: number; h: number }[] | null>(null);

    const { highlight } = useLocalSearchParams<{ highlight?: string }>();
    useEffect(() => {
        if (typeof highlight === 'string' && highlight) setHighlightId(highlight);
    }, [highlight]);

    useReadWhenSeen(useCallback(async () => {
        const times = await readClockTimes(phoneStorage);
        setClockTimes((before) =>
            JSON.stringify(before) === JSON.stringify(times) ? before : times
        );
    }, []));

    // What every row and line shows can change while the page is open: an
    // alert comes and brings its Snooze, a tick's time runs out, the next
    // missed one comes due, an early reminder goes off (piece 6). One look
    // asks the engine once per reminder, and the page draws again only when
    // an answer changes.
    const [look, setLook] = useState<Look>({});
    useFocusEffect(
        useCallback(() => {
            const takeLook = () => {
                const rows = way.rows(items);
                const rowIds = new Set(rows.map((one) => one.id));
                // On Daily, a reminder with lines to draw and no row today.
                const ownersBesides = way.lineOwners(items).filter((one) => !rowIds.has(one.id));
                const shownById = rowsShownNow([...rows, ...ownersBesides], clockTimes);
                const next: Look = {};
                for (const one of rows) {
                    next[one.id] = { ...shownById[one.id], when: way.whenLineOf(one) };
                }
                for (const one of ownersBesides) {
                    next[one.id] = { ...shownById[one.id], when: '' };
                }
                setLook((before) =>
                    JSON.stringify(before) === JSON.stringify(next) ? before : next
                );
            };
            takeLook();
            const timer = setInterval(takeLook, 2000);
            return () => clearInterval(timer);
        }, [items, way, clockTimes]),
    );

    // Done on a row marks the time the row shows; on a live missed line, that
    // missed time, not the next.
    const markDone = (id: string, due: number | null) => {
        void markReminderDone(id, due, 'list');
    };

    const openSnooze = (id: string) => {
        const shown = look[id];
        if (shown) setSnoozeFor({ id, due: shown.snoozeTime });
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
                    void markReminderNotDone(item.id);
                },
            },
        ]);
    };

    const chooseSnooze = (choice: PushBackChoice) => {
        if (!snoozeFor) return;
        const { id, due } = snoozeFor;
        setSnoozeFor(null);
        void snoozeReminder(id, choice, due, 'list').then((snoozed) => {
            if (snoozed === null) return;
            const line = rowsShownNow([snoozed], clockTimes)[snoozed.id].snoozeLine;
            Alert.alert(
                'Snoozed',
                line === null ? snoozed.label : `${snoozed.label}\n${line}`,
            );
        });
    };

    // Skip in the Snooze pop-up finishes the live time, as the alert's Skip
    // does, and saves the same stamp (Patrick, 166-new).
    const chooseSkip = () => {
        if (!snoozeFor) return;
        const { id, due } = snoozeFor;
        setSnoozeFor(null);
        void skipReminder(id, due, 'list');
    };

    const beginDrag = useCallback((id: string) => {
        const vis = visibleRef.current;
        const startIndex = vis.findIndex((one) => one.id === id);
        if (startIndex < 0) return;
        dragMeta.current = { id };
        dragToIndex.current = startIndex;
        draggingIdRef.current = id;
        const top = sectionY.current;
        // Every visible row has reported its place before it can be held, so
        // a missing one means the layout is not settled: no drag begins.
        const cells = vis.map((one) => {
            const slot = rowSlots.current[one.id];
            if (!slot) return null;
            return { y: top + slot.y, h: slot.h };
        }).filter((slot): slot is { y: number; h: number } => slot != null);
        if (cells.length !== vis.length) {
            dragMeta.current = null;
            draggingIdRef.current = null;
            return;
        }
        dragCells.current = cells;
        setDraggingId(id);
        setDragFromIndex(startIndex);
        setDragHoverIndex(startIndex);
    }, [visibleRef]);

    const moveDrag = useCallback((y: number) => {
        if (!dragMeta.current) return;
        const cells = dragCells.current;
        if (!cells) return;
        const nextIndex = rowUnderPlace(placeInList(y, listTop.current, scrolled.current), cells);
        dragToIndex.current = nextIndex;
        setDragHoverIndex((current) => current === nextIndex ? current : nextIndex);
    }, []);

    const endDrag = useCallback(() => {
        const meta = dragMeta.current;
        if (!meta && !draggingIdRef.current) return;
        if (meta) {
            const held = meta;
            const place = dragToIndex.current;
            void addingAndChangingWaits().then((waits) => {
                if (waits) return;
                void applyReminderChange((list) => way.dragTo(list, held.id, place));
            });
        }
        dragMeta.current = null;
        draggingIdRef.current = null;
        dragCells.current = null;
        setDraggingId(null);
        setDragFromIndex(null);
        setDragHoverIndex(null);
    }, [way]);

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
        const hasMissedLines = (look[id]?.missedLines.length ?? 0) > 0;
        const message = hasMissedLines
            ? `"${name}" will be gone, the whole reminder, not only its missed times.`
            : 'Remove this entry?';
        Alert.alert('Delete', message, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                    void deleteReminder(id);
                },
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
                        onPress: () => {
                            void deleteMissedTimes(id, line.days);
                        },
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
        router.push(ownPageOf(item.kind, item.id));
    };

    const linesBelowFor = (item: ReminderItem): ReactNode => {
        const shown = look[item.id];
        if (shown === undefined) return null;
        const lines = shown.missedLines;
        const coming = shown.comingUpLine;
        if (lines.length === 0 && coming === null) return null;
        const label = way.labelOf(item);
        const ownPage = !isVisitor(kind, item);
        const goToOwnPage = ownPage ? undefined : () => openOwnPage(item);
        // Buttons only on its own page; on Daily a visitor's line has none,
        // and a missed Daily's never does.
        const liveDay = ownPage ? shown.liveMissedDay : null;
        const comingLine = coming === null ? null : (
            <MissedLineRow
                key={`${item.id}-coming-up`}
                label={label}
                words={coming}
                onTap={goToOwnPage}
            />
        );
        return [comingLine, ...lines.map((line) => {
            // The live one is a line of its own, never the folded line.
            const live = liveDay !== null
                && line.days.length === 1 && line.days[0] === liveDay;
            const snoozable = live && shown.canSnooze;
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
        && ((look[one.id]?.missedLines.length ?? 0) > 0 || (look[one.id]?.comingUpLine ?? null) !== null));

    return (
        <GestureHandlerRootView style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={
                    <PageHeader
                        left={<HomeButton />}
                        title={pageLabelFor(kind)}
                        right={
                            <View style={styles.headerRight}>
                                <HeaderButton
                                    label={PAGE_LABELS.log}
                                    onPress={() => {
                                        router.push({ pathname: '/log', params: { kind, returnTo } } as Href);
                                    }}
                                />
                                <HeaderButton
                                    label="+ Add"
                                    onPress={() => {
                                        void addingAndChangingWaits().then((waits) => {
                                            if (waits) return;
                                            router.push({ pathname: '/item-edit', params: { kind, returnTo } } as Href);
                                        });
                                    }}
                                />
                            </View>
                        }
                    />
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
                    {saved?.failed ? (
                        <RemindersUnread />
                    ) : (
                        <>
                            <Text style={styles.hintText}>Hold and slide to reorder · Tap to edit · Swipe to delete</Text>
                            {visible.map((item, index) => (
                                <MeasuredRow
                                    key={item.id}
                                    id={item.id}
                                    onSlot={(id, y, h) => {
                                        rowSlots.current[id] = { y, h };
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
                                                    rowSlots.current[draggingId]?.h ?? 40,
                                                )
                                                : 0
                                        }
                                        label={way.labelOf(item)}
                                        subtitle={look[item.id]?.when ?? way.whenLineOf(item)}
                                        // While a missed line holds the live time, its
                                        // Snooze is on that line; the row waits (#163-new).
                                        canSnooze={(look[item.id]?.canSnooze ?? false) && (look[item.id]?.liveMissedDay ?? null) === null}
                                        // A visitor has no tick on Daily, so Done is a word on its row.
                                        snoozeLine={isVisitor(kind, item) && (look[item.id]?.doneToday ?? false)
                                            ? 'Done'
                                            : look[item.id]?.snoozeLine ?? null}
                                        warningLines={appointmentWarningLines(item)}
                                        ticked={look[item.id]?.ticked ?? false}
                                        withButtons={!isVisitor(kind, item)}
                                        onTap={() => {
                                            if (highlightId === item.id) {
                                                setHighlightId(null);
                                                return;
                                            }
                                            if (isVisitor(kind, item)) {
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
                                            const shown = look[item.id];
                                            if (!shown) return;
                                            if (shown.ticked) undoDone(item.id);
                                            else markDone(item.id, shown.doneTime);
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
    });
