import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useLandscapeHeaderSide, type LandscapeHeaderSide } from '../components/AppOrientation';
import { Cover } from '../components/Cover';
import { useNewest } from '../components/newest';
import { HeaderButton, PageFrame, PageHeader, rotateToFillStyle, uprightInLandscape, useLandscape } from '../components/PageFrame';
import { Popup, PopupButton } from '../components/Popup';
import { PAGE_LABELS } from '../constants/page-names';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import { FIRST_OPEN_PARAGRAPHS } from '../constants/user-guide';
import {
    HOME_BADGES,
    moveHomeBadge,
    readHomeArrangement,
    writeHomeArrangement,
    type HomeBadge,
} from '../modules/home-badges';
import { markGuideSeen, readGuideSeen } from '../modules/guide-seen';
import { phoneStorage } from '../modules/phone-storage';
import { readUserName } from '../modules/user-name';

const HOME_COLUMNS = 2;
const GRID_INSET = 12;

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
    styles,
    onOpen,
    onHold,
    onDragStart,
    onDragMove,
    onDragEnd,
    onSlot,
    onBindRebase,
}: {
    badge: HomeBadge;
    landscape: boolean;
    headerSide: LandscapeHeaderSide | null;
    editing: boolean;
    dragging: boolean;
    styles: ReturnType<typeof makeStyles>;
    onOpen: () => void;
    onHold: () => void;
    onDragStart: (id: string, x: number, y: number) => void;
    onDragMove: (x: number, y: number) => void;
    onDragEnd: () => void;
    onSlot: (id: string, x: number, y: number, w: number, h: number) => void;
    onBindRebase: (rebase: ((sx: number, sy: number) => void) | null) => void;
}) {
    const onOpenNewest = useNewest(onOpen);
    const onHoldNewest = useNewest(onHold);
    const onDragStartNewest = useNewest(onDragStart);
    const onDragMoveNewest = useNewest(onDragMove);
    const onDragEndNewest = useNewest(onDragEnd);

    const tapJS = useCallback(() => { onOpenNewest.current(); }, [onOpenNewest]);
    const holdJS = useCallback(() => { onHoldNewest.current(); }, [onHoldNewest]);
    const startJS = useCallback((id: string, x: number, y: number) => { onDragStartNewest.current(id, x, y); }, [onDragStartNewest]);
    const moveJS = useCallback((x: number, y: number) => { onDragMoveNewest.current(x, y); }, [onDragMoveNewest]);
    const endJS = useCallback(() => { onDragEndNewest.current(); }, [onDragEndNewest]);

    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const lifted = useSharedValue(0);
    const startAbsX = useSharedValue(0);
    const startAbsY = useSharedValue(0);
    const fingerX = useSharedValue(0);
    const fingerY = useSharedValue(0);
    const turn = landscape ? (headerSide === 'right' ? 2 : 1) : 0;

    // The one place the finger's place becomes the tile's slide, turned with
    // the page. The drag calls it on the animation thread; a rebase, after
    // the grid reorders under the finger, calls it from the page.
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

    const tileRef = useRef<View>(null);
    const rebase = useCallback((sx: number, sy: number) => {
        startAbsX.set(startAbsX.get() + sx);
        startAbsY.set(startAbsY.get() + sy);
        placeAtFinger(fingerX.get(), fingerY.get());
    }, [startAbsX, startAbsY, fingerX, fingerY, placeAtFinger]);
    const rebaseNewest = useNewest(rebase);
    const onBindRebaseNewest = useNewest(onBindRebase);
    const bindLatest = useCallback(() => {
        onBindRebaseNewest.current(rebaseNewest.current);
    }, [onBindRebaseNewest, rebaseNewest]);

    const gesture = useMemo(() => {
        if (editing) {
            return Gesture.Pan()
                .minDistance(4)
                .onStart((e) => {
                    lifted.set(1);
                    translateX.set(0);
                    translateY.set(0);
                    startAbsX.set(e.absoluteX);
                    startAbsY.set(e.absoluteY);
                    fingerX.set(e.absoluteX);
                    fingerY.set(e.absoluteY);
                    runOnJS(bindLatest)();
                    runOnJS(startJS)(badge.id, e.absoluteX, e.absoluteY);
                })
                .onUpdate((e) => {
                    fingerX.set(e.absoluteX);
                    fingerY.set(e.absoluteY);
                    placeAtFinger(e.absoluteX, e.absoluteY);
                    runOnJS(moveJS)(e.absoluteX, e.absoluteY);
                })
                .onFinalize(() => {
                    translateX.set(0);
                    translateY.set(0);
                    lifted.set(0);
                    runOnJS(endJS)();
                });
        }
        const hold = Gesture.LongPress().minDuration(400).onStart(() => {
            runOnJS(holdJS)();
        });
        const tap = Gesture.Tap().onEnd(() => {
            runOnJS(tapJS)();
        });
        return Gesture.Exclusive(hold, tap);
    }, [editing, badge.id, startJS, moveJS, endJS, holdJS, tapJS, bindLatest, placeAtFinger, translateX, translateY, lifted, startAbsX, startAbsY, fingerX, fingerY]);

    useEffect(() => {
        if (!dragging) return;
        const bind = onBindRebaseNewest.current;
        bind(rebase);
        return () => bind(null);
    }, [dragging, rebase, onBindRebaseNewest]);

    const liftedStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.get() }, { translateY: translateY.get() }],
        zIndex: lifted.get() ? 20 : 0,
        elevation: lifted.get() ? 8 : 0,
    }));

    return (
        <View
            ref={tileRef}
            collapsable={false}
            style={[styles.tile, dragging && styles.tileFront]}
            onLayout={() => {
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
    const [draggingId, setDraggingId] = useState<string | null>(null);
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

    // The badges as drawn; a drag also writes it directly, so a quick second
    // move reads the order it just made rather than the drawing before it.
    const badgesRef = useNewest(badges);
    const slots = useRef<Record<string, { x: number; y: number; w: number; h: number }>>({});
    const dragMeta = useRef<{ id: string; before: HomeBadge[] } | null>(null);
    const dragToIndex = useRef(0);
    const dragCells = useRef<{ x: number; y: number; w: number; h: number }[] | null>(null);
    const rebaseDrag = useRef<((sx: number, sy: number) => void) | null>(null);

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

    const openBadge = (id: string) => {
        router.push(`/${id}` as Href);
    };

    const beginDrag = useCallback((id: string, _x: number, _y: number) => {
        const list = badgesRef.current;
        dragMeta.current = { id, before: list };
        dragToIndex.current = list.findIndex((one) => one.id === id);
        dragCells.current = list.map((one) => slots.current[one.id]).filter(
            (slot): slot is { x: number; y: number; w: number; h: number } => slot != null,
        );
        if (dragCells.current.length !== list.length) dragCells.current = null;
        setDraggingId(id);
    }, [badgesRef]);

    const moveDrag = useCallback((absX: number, absY: number) => {
        const meta = dragMeta.current;
        const cells = dragCells.current;
        if (!meta || !cells) return;
        let best = 0;
        let bestD = Infinity;
        cells.forEach((slot, i) => {
            const cx = slot.x + slot.w / 2;
            const cy = slot.y + slot.h / 2;
            const d = (cx - absX) ** 2 + (cy - absY) ** 2;
            if (d < bestD) {
                bestD = d;
                best = i;
            }
        });
        dragToIndex.current = best;
        const from = badgesRef.current.findIndex((one) => one.id === meta.id);
        if (from < 0 || from === best) return;
        const sx = cells[best].x - cells[from].x;
        const sy = cells[best].y - cells[from].y;
        rebaseDrag.current?.(sx, sy);
        const next = moveHomeBadge(badgesRef.current, meta.id, best);
        badgesRef.current = next;
        setBadges(next);
    }, [badgesRef]);

    const endDrag = useCallback(() => {
        const meta = dragMeta.current;
        if (meta) {
            const next = moveHomeBadge(badgesRef.current, meta.id, dragToIndex.current);
            badgesRef.current = next;
            setBadges(next);
            void saveOrder(next, meta.before);
        }
        dragMeta.current = null;
        dragCells.current = null;
        setDraggingId(null);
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
                    <View style={styles.header}>
                        {/* Home hands the one header its own title as the middle part;
                            the greeting line below spans the full width. */}
                        <PageHeader
                            left={editing ? <HeaderButton label="Done" onPress={leaveEdit} /> : undefined}
                            middle={<Text style={styles.title}>{PAGE_LABELS.home}</Text>}
                        />
                        <View style={styles.subtitleRow}>
                            <View style={{ width: 70, alignItems: 'flex-start' }}>
                                <Image
                                    source={require('../assets/images/icon-face.png')}
                                    style={[styles.headerIcon, uprightInLandscape(landscape, headerSide)]}
                                />
                            </View>
                            <View style={{ flex: 1, alignItems: 'center' }}>
                                <Text style={styles.subtitle}>Good to see you{userName ? `, ${userName}` : ''}!</Text>
                            </View>
                            <TouchableOpacity onPress={() => router.push('/settings')} style={{ width: 70, alignItems: 'flex-end' }} hitSlop={{ top: 12, bottom: 12, left: 10, right: 10 }}>
                                <Ionicons name="settings" size={32} color={theme.settingsGear} />
                            </TouchableOpacity>
                        </View>
                    </View>
                }
            >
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
                            {badges.map((badge) => (
                                <HomeBadgeTile
                                    key={badge.id}
                                    badge={badge}
                                    landscape={landscape}
                                    headerSide={headerSide}
                                    editing={editing}
                                    dragging={draggingId === badge.id}
                                    styles={styles}
                                    onOpen={() => openBadge(badge.id)}
                                    onHold={() => setHoldBadge(badge)}
                                    onDragStart={beginDrag}
                                    onDragMove={moveDrag}
                                    onDragEnd={endDrag}
                                    onSlot={(id, x, y, w, h) => {
                                        slots.current[id] = { x, y, w, h };
                                    }}
                                    onBindRebase={(rebase) => {
                                        rebaseDrag.current = rebase;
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
        header: {
            paddingBottom: 12,
        },
        subtitleRow: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
        },
        headerIcon: {
            width: 32,
            height: 32,
            tintColor: t.settingsGear,
        },
        title: {
            fontSize: t.titleSize,
            fontWeight: t.titleWeight,
            color: t.titleText,
            fontStyle: 'italic',
            fontFamily: 'Georgia',
            flex: 1,
            textAlign: 'center',
        },
        subtitle: {
            fontSize: t.subtitleSize,
            paddingBottom: 12,
            color: t.subtitleText,
            fontWeight: t.subtitleWeight,
            fontStyle: 'italic',
            fontFamily: 'Georgia',
            marginTop: 4,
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
