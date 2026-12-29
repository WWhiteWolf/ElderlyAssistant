import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from './Card';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';

/**
 * A pop-up's button: solid for the main act, quiet for the rest. The
 * frame's own pair below uses it, and a pop-up with buttons of its own
 * arrangement stacks these, so the look is written once.
 */
export function PopupButton({
    look = 'solid',
    label,
    onPress,
    disabled = false,
    waiting = false,
    style,
}: {
    look?: 'solid' | 'quiet';
    label: string;
    onPress: () => void;
    disabled?: boolean;
    /** Waiting on what its tap began: it says so in place of its label, and takes no tap. */
    waiting?: boolean;
    style?: StyleProp<ViewStyle>;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    return (
        <TouchableOpacity
            style={[styles.button, look === 'quiet' ? styles.quietButton : styles.solidButton, style]}
            onPress={onPress}
            disabled={disabled || waiting}
        >
            <Text style={look === 'quiet' ? styles.quietButtonText : styles.solidButtonText}>
                {waiting ? 'Please wait' : label}
            </Text>
        </TouchableOpacity>
    );
}

/**
 * The one pop-up frame: the gray behind, the card, the title, and the
 * quiet-and-solid button pair. Whether the page behind is darkened, and
 * whether the card sits in the middle or at the bottom, are told here.
 * Undarkened, the card carries a shadow instead, to set it apart.
 * Most pop-ups sit inside a Cover; the see-through pages draw it as
 * their whole screen.
 *
 * The card never grows past the screen: its words scroll, and the title
 * and the button pair stay in view, so no pop-up has to remember to.
 */
export function Popup({
    title,
    darkened = true,
    atBottom = false,
    avoidKeyboard = false,
    quiet,
    onQuiet,
    solid,
    onSolid,
    children,
}: {
    title?: string;
    darkened?: boolean;
    atBottom?: boolean;
    avoidKeyboard?: boolean;
    /** The quiet button of the pair, by its label. */
    quiet?: string;
    onQuiet?: () => void;
    /** The solid button of the pair, by its label. */
    solid?: string;
    onSolid?: () => void;
    children?: ReactNode;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const insets = useSafeAreaInsets();

    const laidOut = (
        <View
            style={[
                styles.overlay,
                darkened && { backgroundColor: theme.popupShade },
                atBottom ? [styles.overlayAtBottom, { paddingBottom: 12 + insets.bottom }] : styles.overlayMiddle,
            ]}
        >
            <Card style={[styles.frame, !darkened && styles.frameUndarkened]}>
                {title !== undefined && <Text style={styles.title}>{title}</Text>}
                <ScrollView style={styles.words} keyboardShouldPersistTaps="handled">
                    {children}
                </ScrollView>
                {(quiet !== undefined || solid !== undefined) && (
                    <View style={styles.buttonRow}>
                        {quiet !== undefined && onQuiet !== undefined && (
                            <View style={styles.buttonCell}>
                                <PopupButton look="quiet" label={quiet} onPress={onQuiet} />
                            </View>
                        )}
                        {solid !== undefined && onSolid !== undefined && (
                            <View style={styles.buttonCell}>
                                <PopupButton label={solid} onPress={onSolid} />
                            </View>
                        )}
                    </View>
                )}
            </Card>
        </View>
    );

    if (!avoidKeyboard) return laidOut;
    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
            {laidOut}
        </KeyboardAvoidingView>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        overlay: { flex: 1 },
        overlayMiddle: {
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
        },
        overlayAtBottom: {
            justifyContent: 'flex-end',
            alignItems: 'center',
            paddingHorizontal: 12,
        },
        // How big the card is: the width of its overlay, and never past
        // most of the screen's height.
        frame: {
            padding: 16,
            width: '100%',
            maxHeight: '90%',
        },
        // The words take their own height and give way to the title and the
        // buttons when the card is at its limit, scrolling instead of growing.
        words: {
            flexGrow: 0,
            flexShrink: 1,
        },
        // A shadow and a firmer edge set the card apart when the page
        // behind it is not darkened.
        frameUndarkened: {
            borderWidth: 1,
            shadowColor: '#000',
            shadowOpacity: 0.25,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: -2 },
            elevation: 12,
        },
        title: {
            fontSize: 18,
            fontWeight: '600',
            color: t.cardTitle,
            marginBottom: 10,
        },
        buttonRow: {
            flexDirection: 'row',
            gap: 8,
            marginTop: 6,
        },
        buttonCell: { flex: 1 },
        button: {
            padding: 12,
            borderRadius: 8,
            alignItems: 'center',
        },
        // The quiet button is outlined; the solid one carries an invisible
        // border of the same width, so the two stay the same size (#47 rule).
        solidButton: {
            backgroundColor: t.buttonPrimary,
            borderWidth: 1,
            borderColor: t.buttonPrimary,
        },
        solidButtonText: { color: t.buttonPrimaryText, fontWeight: '600', fontSize: 16 },
        quietButton: {
            backgroundColor: t.buttonNeutral,
            borderWidth: 1,
            borderColor: t.buttonNeutralBorder,
        },
        quietButtonText: { color: t.buttonNeutralText, fontWeight: '600', fontSize: 16 },
    });
