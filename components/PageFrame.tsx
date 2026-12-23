import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../constants/Themes';
import { useLandscapeHeaderSide, type LandscapeHeaderSide } from './AppOrientation';
import Bridge from './Bridge';

/** The one way of going Home: the stack is cleared, so no page stays open underneath. */
export function goHome() {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/home');
}

export function useLandscape(): boolean {
    const { width, height } = useWindowDimensions();
    return width > height;
}

/**
 * The room a scrolling list leaves for the phone's bottom edge. The frame
 * itself pads Android's; on the iPhone the list keeps its last row above
 * the home bar with this.
 */
export function useBottomEdgeRoom(): ViewStyle | null {
    const insets = useSafeAreaInsets();
    if (Platform.OS === 'android') return null;
    return { marginBottom: insets.bottom };
}

export function uprightInLandscape(
    landscape: boolean,
    headerSide: LandscapeHeaderSide | null = 'left',
) {
    if (!landscape) return null;
    return {
        transform: [{ rotate: headerSide === 'right' ? ('-90deg' as const) : ('90deg' as const) }],
    };
}

/** Lay out a child at swapped size, then turn it to fill the parent. Same move as the landscape header band. */
export function rotateToFillStyle(
    parentWidth: number,
    parentHeight: number,
    headerSide: LandscapeHeaderSide | null,
): ViewStyle {
    if (parentWidth <= 0 || parentHeight <= 0) return { flex: 1 };
    const rotate = headerSide === 'right' ? ('90deg' as const) : ('-90deg' as const);
    return {
        width: parentHeight,
        height: parentWidth,
        transform: [
            { translateX: (parentWidth - parentHeight) / 2 },
            { translateY: (parentHeight - parentWidth) / 2 },
            { rotate },
        ],
    };
}

/** The size of a header corner: a control's, and the plain space where there is none. */
const HEADER_CORNER = 54;

/**
 * The one header corner control: the corner's size, and in landscape it
 * turns in place so what it holds sits the right way up. The round button
 * draws its ring and lettering inside it; Home's gear sits in it as it is.
 */
export function HeaderControl({
    onPress,
    accessibilityLabel,
    style,
    children,
}: {
    onPress: () => void;
    accessibilityLabel?: string;
    style?: StyleProp<ViewStyle>;
    children: ReactNode;
}) {
    const landscape = useLandscape();
    const headerSide = useLandscapeHeaderSide();
    return (
        <TouchableOpacity
            onPress={onPress}
            accessibilityLabel={accessibilityLabel}
            style={[styles.headerControl, style, uprightInLandscape(landscape, headerSide)]}
            activeOpacity={0.7}
        >
            {children}
        </TouchableOpacity>
    );
}

/** Round header button: the corner control with a ring and its own lettering. */
export function HeaderButton({ label, onPress }: { label: string; onPress: () => void }) {
    const theme = useTheme();
    return (
        <HeaderControl onPress={onPress} style={[styles.headerRing, { borderColor: theme.headerButton }]}>
            <Text style={[styles.headerBtnText, { color: theme.headerButton }]} numberOfLines={1} adjustsFontSizeToFit>
                {label}
            </Text>
        </HeaderControl>
    );
}

/** The one Home button. */
export function HomeButton() {
    return <HeaderButton label="Home" onPress={goHome} />;
}

/**
 * The one page header: a left button, the title, and the right buttons.
 * A missing corner is plain space of the control's full size, so the middle
 * stays centered and the row is one height on every page (Patrick: the ring
 * in the empty corner comes off).
 * A page whose middle is not the plain title hands it over as `middle`.
 */
export function PageHeader({
    left,
    title,
    middle,
    right,
}: {
    left?: ReactNode;
    title?: string;
    middle?: ReactNode;
    right?: ReactNode;
}) {
    const theme = useTheme();
    return (
        <View style={styles.header}>
            {left ?? <View style={styles.headerCorner} />}
            {middle ?? (
                <Text
                    style={[styles.headerTitle, { color: theme.titleText }]}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                >
                    {title}
                </Text>
            )}
            {right ?? <View style={styles.headerCorner} />}
        </View>
    );
}

/**
 * The one page frame: the header in its band, the Bridge under it, then the
 * page. Every page has the same, so the bottom of the band sits at one place
 * as you go page to page (the ruling in `docs/rulings.md`, the app's design).
 */
export function PageFrame({
    header,
    headerColor,
    children,
}: {
    header: ReactNode;
    headerColor: string;
    children: ReactNode;
}) {
    const theme = useTheme();
    const landscape = useLandscape();
    const headerSide = useLandscapeHeaderSide();
    const insets = useSafeAreaInsets();
    const { height } = useWindowDimensions();
    const [thickness, setThickness] = useState(0);
    const statusBarStyle = landscape ? theme.statusBarOnPage : theme.statusBarOnHeader;

    const chrome = (
        <View
            onLayout={(e) => {
                const h = e.nativeEvent.layout.height;
                setThickness((prev) => (prev === h ? prev : h));
            }}
        >
            {header}
            <Bridge />
        </View>
    );

    if (!landscape) {
        return (
            <View
                style={[
                    styles.frame,
                    Platform.OS === 'android'
                        ? { paddingBottom: insets.bottom, backgroundColor: theme.pageBackground }
                        : null,
                ]}
            >
                <StatusBar style={statusBarStyle} />
                <SafeAreaView style={{ backgroundColor: headerColor }} edges={['top']}>
                    {header}
                </SafeAreaView>
                <Bridge />
                {children}
            </View>
        );
    }

    const band = thickness > 0 ? thickness : 88;
    const shortSide = height;
    const pageBody = (
        <SafeAreaView
            style={{ flex: 1, backgroundColor: theme.pageBackground }}
            edges={['top']}
        >
            <View style={styles.body}>{children}</View>
        </SafeAreaView>
    );

    // The band: the chrome laid out at the screen's length, then turned to
    // fill the band by the one function for it.
    const turnedChrome = (
        <View style={{ width: band, flex: 1, overflow: 'hidden' }}>
            <View style={rotateToFillStyle(band, shortSide, headerSide)}>
                {chrome}
            </View>
        </View>
    );

    if (headerSide === 'right') {
        return (
            <View style={styles.frameLandscape}>
                <StatusBar style={statusBarStyle} />
                {pageBody}
                <SafeAreaView style={{ backgroundColor: headerColor }} edges={['right']}>
                    {turnedChrome}
                </SafeAreaView>
            </View>
        );
    }

    return (
        <View style={styles.frameLandscape}>
            <StatusBar style={statusBarStyle} />
            <SafeAreaView style={{ backgroundColor: headerColor }} edges={['left']}>
                {turnedChrome}
            </SafeAreaView>
            {pageBody}
        </View>
    );
}

const styles = StyleSheet.create({
    frame: { flex: 1 },
    frameLandscape: { flex: 1, flexDirection: 'row' },
    body: { flex: 1 },
    headerControl: {
        width: HEADER_CORNER,
        height: HEADER_CORNER,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerRing: {
        borderRadius: HEADER_CORNER / 2,
        borderWidth: 1,
    },
    headerBtnText: { fontSize: 13, fontWeight: '600' },
    // The plain space of a corner with no control: the control's full size,
    // so the title row keeps one height whether a page has a button there or not.
    headerCorner: { width: HEADER_CORNER, height: HEADER_CORNER },
    header: {
        paddingTop: 20,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: 8,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '500',
        fontStyle: 'italic',
        fontFamily: 'Georgia',
        flex: 1,
        textAlign: 'center',
    },
});
