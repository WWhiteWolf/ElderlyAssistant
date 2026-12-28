import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Image,
    StyleSheet,
    Text,
    View,
    type HostInstance,
} from 'react-native';
import {
    GestureDetector,
    GestureHandlerRootView,
    useCompetingGestures,
    useExclusiveGestures,
    useLongPressGesture,
    usePanGesture,
    useTapGesture,
    type PanGestureActiveEvent,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useLandscapeHeaderSide, type LandscapeHeaderSide } from '../components/AppOrientation';
import { Cover } from '../components/Cover';
import { useNewest } from '../components/newest';
import { HeaderButton, HeaderControl, PageFrame, PageHeader, rotateToFillStyle, uprightInLandscape, useLandscape } from '../components/PageFrame';
import { Popup, PopupButton } from '../components/Popup';
import { PAGE_LABELS } from '../constants/page-names';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import { FIRST_OPEN_PARAGRAPHS } from '../constants/user-guide';
import {
    HOME_BADGES,
    gridStep,
    moveHomeBadge,
    readHomeArrangement,
    writeHomeArrangement,
    type HomeBadge,
} from '../modules/home-badges';
import { markGuideSeen, readGuideSeen } from '../modules/guide-seen';
import { cellUnderPlace, neighborPlace } from '../modules/list-place';
import { phoneStorage } from '../modules/phone-storage';
import { readUserName } from '../modules/user-name';

const HOME_COLUMNS = 2;
const GRID_INSET = 12;

/** A badge standing in its own place: no step across, none down. */
const IN_PLACE = { across: 0, down: 0 };

/** A measured place on the screen: a badge's cell, as the finger finds it. */
type Cell = { x: number; y: number; w: number; h: number };

/**
 * A drag under way, as Home draws it: the badge held, where it started and
 * the place it is over now. The badges between stand aside; the order itself
 * changes only when the badge is let go, so nothing is rearranged under the
 * finger. The newer finger reading ends a hold when the view under the finger
 * is taken out of the screen and put back, as a rearranged grid would do.
 */
interface DragShown {
    id: string;
    fromIndex: number;
    hoverIndex: number;
}

function comfortablePicture(cellWidth: number, cellHeight: number, labelSize: number) {
    const labelBlock = labelSize * 1.25 + 8;
    const room = Math.max(0, Math.min(cellWidth - 12, cellHeight - 12 - labelBlock));
    const circle = Math.round(room * 0.72 * 0.95 * 0.95);
    if (circle < 1) return { circle: 48, icon: 24 };
    return { circle, icon: Math.round(circle * 0.5) };
}

function HomeBadgeTile({
    badge,
    landscape,
    headerSide,
    editing,
    dragging,
    aside,
    styles,
    onOpen,
    onHold,
    onDragStart,
    onDragMove,
    onDragEnd,
    onSlot,
}: {
    badge: HomeBadge;
    landscape: boolean;
    headerSide: LandscapeHeaderSide | null;
    editing: boolean;
    dragging: boolean;
    /** How far this badge stands aside while another is held: badges across and rows down. */
    aside: { across: number; down: number };
    styles: ReturnType<typeof makeStyles>;
    onOpen: () => void;
    onHold: () => void;
    onDragStart: (id: string) => void;
    onDragMove: (x: number, y: number) => void;
    onDragEnd: () => void;
    onSlot: (id: string, x: number, y: number, w: number, h: number) => void;
}) {
    const onOpenNewest = useNewest(onOpen);
    const onHoldNewest = useNewest(onHold);
    const onDragStartNewest = useNewest(onDragStart);
    const onDragMoveNewest = useNewest(onDragMove);
    const onDragEndNewest = useNewest(onDragEnd);

    const tapJS = useCallback(() => { onOpenNewest.current(); }, [onOpenNewest]);
    const holdJS = useCallback(() => { onHoldNewest.current(); }, [onHoldNewest]);
    const startJS = useCallback((id: string) => { onDragStartNewest.current(id); }, [onDragStartNewest]);
    const moveJS = useCallback((x: number, y: number) => { onDragMoveNewest.current(x, y); }, [onDragMoveNewest]);
    const endJS = useCallback(() => { onDragEndNewest.current(); }, [onDragEndNewest]);

    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const lifted = useSharedValue(0);
    const startAbsX = useSharedValue(0);
    const startAbsY = useSharedValue(0);
    // The tile's own size, in its own frame, by which it steps aside; and how
    // many steps it stands aside now.
    const tileW = useSharedValue(0);
    const tileH = useSharedValue(0);
    const asideAcross = useSharedValue(aside.across);
    const asideDown = useSharedValue(aside.down);
    useEffect(() => {
        asideAcross.set(aside.across);
        asideDown.set(aside.down);
    }, [aside.across, aside.down, asideAcross, asideDown]);
    const turn = landscape ? (headerSide === 'right' ? 2 : 1) : 0;

    // The one place the finger's place becomes the tile's slide, turned with
    // the page. The drag calls it on the animation thread.
    const placeAtFinger = useCallback((absX: number, absY: number) => {
        'worklet';
        const dx = absX - startAbsX.get();
        const dy = absY - startAbsY.get();
        if (turn === 2) {
            translateX.set(dy);
            translateY.set(-dx);
        } else if (turn === 1) {
            translateX.set(-dy);
            translateY.set(dx);
        } else {
            translateX.set(dx);
            translateY.set(dy);
        }
    }, [startAbsX, startAbsY, translateX, translateY, turn]);

    const tileRef = useRef<HostInstance>(null);

    // The slide while editing, and the hold and the tap otherwise, written the
    // hook way of Gesture Handler 3. Each is a settings object kept with
    // useMemo, so the detector is not handed a new one on every draw. Their
    // callbacks run on the animation thread, so each is marked a worklet by
    // hand, since the automatic marking does not reach inside useMemo, and
    // each reaches the page through scheduleOnRN.
    //
    // All three stay on the badge for its whole life, joined into the one
    // gesture its detector is handed, as a row's are. Edit Home Screen turns
    // the slide on and the hold and the tap off, each by its own `enabled`.
    // The detector is never handed a different gesture: when it is, Gesture
    // Handler 3.3.0 keeps the first one's listener on the animation thread
    // (its `ReanimatedNativeDetector` gives Reanimated's events manager the
    // first drawing's handlers and never the later ones), so a slide handed
    // over in place of the hold and the tap was never heard, and no badge
    // moved.
    const drag = usePanGesture(useMemo(() => ({
        enabled: editing,
        minDistance: 4,
        onActivate: (e: PanGestureActiveEvent) => {
            'worklet';
            lifted.set(1);
            translateX.set(0);
            translateY.set(0);
            startAbsX.set(e.absoluteX);
            startAbsY.set(e.absoluteY);
            scheduleOnRN(startJS, badge.id);
        },
        onUpdate: (e: PanGestureActiveEvent) => {
            'worklet';
            placeAtFinger(e.absoluteX, e.absoluteY);
            scheduleOnRN(moveJS, e.absoluteX, e.absoluteY);
        },
        onFinalize: () => {
            'worklet';
            translateX.set(0);
            translateY.set(0);
            lifted.set(0);
            scheduleOnRN(endJS);
        },
    }), [editing, badge.id, startJS, moveJS, endJS, placeAtFinger, translateX, translateY, lifted, startAbsX, startAbsY]));
    const hold = useLongPressGesture(useMemo(() => ({
        enabled: !editing,
        minDuration: 400,
        onActivate: () => {
            'worklet';
            scheduleOnRN(holdJS);
        },
    }), [editing, holdJS]));
    const tap = useTapGesture(useMemo(() => ({
        enabled: !editing,
        onActivate: () => {
            'worklet';
            scheduleOnRN(tapJS);
        },
    }), [editing, tapJS]));
    // The tap waits for the hold to fail; the slide stands apart from both.
    const holdOrTap = useExclusiveGestures(hold, tap);
    const gesture = useCompetingGestures(drag, holdOrTap);

    const liftedStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: translateX.get() + asideAcross.get() * tileW.get() },
            { translateY: translateY.get() + asideDown.get() * tileH.get() },
        ],
        zIndex: lifted.get() ? 20 : 0,
        elevation: lifted.get() ? 8 : 0,
    }));

    return (
        <View
            ref={tileRef}
            collapsable={false}
            style={[styles.tile, dragging && styles.tileFront]}
            onLayout={(e) => {
                tileW.set(e.nativeEvent.layout.width);
                tileH.set(e.nativeEvent.layout.height);
                tileRef.current?.measureInWindow((x, y, w, h) => {
                    onSlot(badge.id, x, y, w, h);
                });
            }}
        >
            <Animated.View style={[styles.tileLift, liftedStyle, dragging && styles.tileDragging]}>
                <GestureDetector gesture={gesture}>
                    <View style={styles.tileHit}>
                        <View style={[styles.tileInner, uprightInLandscape(landscape, headerSide)]}>
                            <View style={styles.iconCircle}>
                                <Text style={styles.tileIcon}>{badge.icon}</Text>
                            </View>
                            <Text style={styles.tileLabel}>{badge.label}</Text>
                        </View>
                    </View>
                </GestureDetector>
            </Animated.View>
        </View>
    );
}

export default function HomeScreen() {
    const router = useRouter();
    const theme = useTheme();
    const landscape = useLandscape();
    const headerSide = useLandscapeHeaderSide();

    const [userName, setUserName] = useState('');
    const [badges, setBadges] = useState<HomeBadge[]>(HOME_BADGES);
    const [editing, setEditing] = useState(false);
    const [holdBadge, setHoldBadge] = useState<HomeBadge | null>(null);
    const [drag, setDrag] = useState<DragShown | null>(null);
    const [showWelcome, setShowWelcome] = useState(false);
    const [bodySize, setBodySize] = useState({ width: 0, height: 0 });

    const picture = useMemo(() => {
        const { width, height } = bodySize;
        if (width <= 0 || height <= 0) return { circle: 48, icon: 24 };
        const localW = landscape ? height : width;
        const localH = landscape ? width : height;
        const rows = Math.ceil(HOME_BADGES.length / HOME_COLUMNS);
        const cellW = (localW - GRID_INSET * 2) / HOME_COLUMNS;
        const cellH = (localH - GRID_INSET * 2) / rows;
        return comfortablePicture(cellW, cellH, theme.tileLabelSize);
    }, [bodySize, landscape, theme.tileLabelSize]);

    const styles = makeStyles(theme, picture);

    // The badges as drawn; a finished drag also writes it directly, so a quick
    // second hold reads the order it just made rather than the drawing before it.
    const badgesRef = useNewest(badges);
    const slots = useRef<Record<string, Cell>>({});
    const dragMeta = useRef<{ id: string; before: HomeBadge[] } | null>(null);
    const dragToIndex = useRef(0);
    const dragCells = useRef<Cell[] | null>(null);

    // Saved each time a badge is let go. When it could not be saved, the badges
    // go back to where they were before the drag.
    const saveOrder = useCallback(async (list: HomeBadge[], before: HomeBadge[]) => {
        if (!(await writeHomeArrangement(phoneStorage, list))) setBadges(before);
    }, []);

    useFocusEffect(
        useCallback(() => {
            const load = async () => {
                const name = await readUserName(phoneStorage);
                if (name) setUserName(name);
                setBadges(await readHomeArrangement(phoneStorage));
                setShowWelcome(!(await readGuideSeen(phoneStorage)));
            };
            load();
        }, [])
    );

    const openBadge = (id: HomeBadge['id']) => {
        router.push(`/${id}`);
    };

    const beginDrag = useCallback((id: string) => {
        const list = badgesRef.current;
        const startIndex = list.findIndex((one) => one.id === id);
        if (startIndex < 0) return;
        // Every badge has reported its place before one can be held, so a
        // missing one means the layout is not settled: no drag begins.
        const cells = list.map((one) => slots.current[one.id]).filter((cell): cell is Cell => cell != null);
        if (cells.length !== list.length) return;
        dragMeta.current = { id, before: list };
        dragToIndex.current = startIndex;
        dragCells.current = cells;
        setDrag({ id, fromIndex: startIndex, hoverIndex: startIndex });
    }, [badgesRef]);

    const moveDrag = useCallback((absX: number, absY: number) => {
        if (!dragMeta.current) return;
        const cells = dragCells.current;
        if (!cells) return;
        const nextIndex = cellUnderPlace(absX, absY, cells);
        dragToIndex.current = nextIndex;
        setDrag((shown) => shown === null || shown.hoverIndex === nextIndex
            ? shown
            : { ...shown, hoverIndex: nextIndex });
    }, []);

    const endDrag = useCallback(() => {
        const held = dragMeta.current;
        if (!held) return;
        const next = moveHomeBadge(badgesRef.current, held.id, dragToIndex.current);
        badgesRef.current = next;
        setBadges(next);
        void saveOrder(next, held.before);
        dragMeta.current = null;
        dragCells.current = null;
        setDrag(null);
    }, [badgesRef, saveOrder]);

    const leaveEdit = useCallback(() => {
        setEditing(false);
    }, []);

    const dismissWelcome = useCallback(() => {
        setShowWelcome(false);
        void markGuideSeen(phoneStorage);
    }, []);

    const ready = !landscape || bodySize.width > 0;
    const gridStyle = landscape
        ? rotateToFillStyle(bodySize.width, bodySize.height, headerSide)
        : styles.gridFill;

    return (
        <GestureHandlerRootView style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={
                    <PageHeader
                        left={editing ? <HeaderButton label="Done" onPress={leaveEdit} /> : undefined}
                        title={PAGE_LABELS.home}
                        right={
                            <HeaderControl onPress={() => router.push('/settings')} accessibilityLabel={PAGE_LABELS.settings}>
                                <Ionicons name="settings" size={32} color={theme.settingsGear} />
                            </HeaderControl>
                        }
                    />
                }
            >
            {/* The greeting sits on the page, under the Bridge, so Home's band is
                every page's band. The blank side keeps the words centered on the
                page with the face at the left, as the header's corners do. */}
            <View style={styles.greetingRow}>
                <View style={styles.greetingSide}>
                    <Image source={require('../assets/images/icon-face.png')} style={styles.greetingFace} />
                </View>
                <Text style={styles.greeting}>Good to see you{userName ? `, ${userName}` : ''}!</Text>
                <View style={styles.greetingSide} />
            </View>
            <View
                style={styles.body}
                onLayout={(e) => {
                    const { width, height } = e.nativeEvent.layout;
                    setBodySize((prev) => (
                        prev.width === width && prev.height === height ? prev : { width, height }
                    ));
                }}
            >
                {ready ? (
                    <View style={gridStyle}>
                        <View style={styles.gridPad}>
                        <View style={styles.grid}>
                            {badges.map((badge, index) => (
                                <HomeBadgeTile
                                    key={badge.id}
                                    badge={badge}
                                    landscape={landscape}
                                    headerSide={headerSide}
                                    editing={editing}
                                    dragging={drag?.id === badge.id}
                                    aside={
                                        drag !== null && badge.id !== drag.id
                                            ? gridStep(index, neighborPlace(index, drag.fromIndex, drag.hoverIndex), HOME_COLUMNS)
                                            : IN_PLACE
                                    }
                                    styles={styles}
                                    onOpen={() => openBadge(badge.id)}
                                    onHold={() => setHoldBadge(badge)}
                                    onDragStart={beginDrag}
                                    onDragMove={moveDrag}
                                    onDragEnd={endDrag}
                                    onSlot={(id, x, y, w, h) => {
                                        slots.current[id] = { x, y, w, h };
                                    }}
                                />
                            ))}
                        </View>
                        </View>
                    </View>
                ) : null}
            </View>
            </PageFrame>
            <Cover visible={showWelcome}>
                <Popup title={PAGE_LABELS.userGuide} solid="Got it" onSolid={dismissWelcome}>
                    {FIRST_OPEN_PARAGRAPHS.map((one) => (
                        <Text key={one} style={styles.welcomeParagraph}>{one}</Text>
                    ))}
                </Popup>
            </Cover>
            <Cover visible={holdBadge != null}>
                <Popup title={holdBadge?.label} quiet="Cancel" onQuiet={() => setHoldBadge(null)}>
                    <PopupButton
                        label="Edit Home Screen"
                        onPress={() => {
                            setHoldBadge(null);
                            setEditing(true);
                        }}
                    />
                </Popup>
            </Cover>
        </GestureHandlerRootView>
    );
}

const makeStyles = (t: Theme, picture: { circle: number; icon: number }) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: t.pageBackground,
        },
        greetingRow: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingTop: 8,
        },
        greetingSide: {
            width: 70,
        },
        greetingFace: {
            width: 32,
            height: 32,
            tintColor: t.tileLabel,
        },
        greeting: {
            flex: 1,
            textAlign: 'center',
            fontSize: t.greetingSize,
            fontWeight: t.greetingWeight,
            color: t.tileLabel,
            fontStyle: 'italic',
            fontFamily: 'Georgia',
        },
        body: {
            flex: 1,
            overflow: 'hidden',
        },
        gridFill: {
            flex: 1,
        },
        gridPad: {
            flex: 1,
            padding: GRID_INSET,
        },
        grid: {
            flex: 1,
            flexDirection: 'row',
            flexWrap: 'wrap',
        },
        tile: {
            width: '50%',
            height: `${100 / Math.ceil(HOME_BADGES.length / HOME_COLUMNS)}%`,
        },
        tileLift: {
            flex: 1,
        },
        tileFront: {
            zIndex: 20,
        },
        tileHit: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
        },
        tileDragging: {
            opacity: 0.92,
        },
        tileInner: {
            alignItems: 'center',
        },
        iconCircle: {
            width: picture.circle,
            height: picture.circle,
            borderRadius: picture.circle / 2,
            backgroundColor: t.tileCircle,
            borderWidth: t.tileCircleBorderWidth,
            borderColor: t.tileCircleBorder,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 8,
        },
        tileIcon: {
            fontSize: picture.icon,
            ...(t.iconShadow ?? {}),
        },
        tileLabel: {
            fontSize: t.tileLabelSize,
            fontWeight: '600',
            fontFamily: t.tileLabelFont,
            color: t.tileLabel,
            textAlign: 'center',
        },
        welcomeParagraph: {
            fontSize: 16,
            color: t.bodyText,
            lineHeight: 22,
            marginBottom: 12,
        },
    });
