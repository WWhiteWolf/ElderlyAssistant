// The warning a page shows when what it keeps on the phone could not be read.
// It is not the same as empty, so the page never shows it as an empty list.

import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../constants/Themes';
import { APP_NAME } from '../constants/page-names';
import { Theme } from '../constants/theme-colors';
import { YES_PARAM } from '../modules/page-params';

export function ReadFailure({
    title,
    leftAlone,
    wayBack,
    onFeedback,
}: {
    /** What could not be read. */
    title: string;
    /** That what is on the phone was left as it was. */
    leftAlone: string;
    /** How to get back what could not be read, when there is a way. */
    wayBack?: string;
    /**
     * What Feedback does on Settings, which opens the Feedback popup itself.
     * Left out, Feedback opens Settings with the popup open.
     */
    onFeedback?: () => void;
}) {
    const router = useRouter();
    const styles = makeStyles(useTheme());
    return (
        <View style={styles.readFailure}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.text}>
                {leftAlone} Close {APP_NAME} and reopen it.
                If this warning is still here, tap Feedback.
            </Text>
            {wayBack === undefined ? null : <Text style={styles.text}>{wayBack}</Text>}
            <TouchableOpacity
                style={styles.button}
                onPress={() => {
                    if (onFeedback !== undefined) {
                        onFeedback();
                        return;
                    }
                    router.push({
                        pathname: '/settings',
                        params: { openFeedback: YES_PARAM },
                    });
                }}
            >
                <Text style={styles.buttonText}>Feedback</Text>
            </TouchableOpacity>
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        readFailure: {
            paddingHorizontal: 6,
            paddingVertical: 8,
        },
        title: {
            color: t.cardTitle,
            fontSize: 18,
            fontWeight: '600',
            textAlign: 'center',
        },
        text: {
            color: t.bodyText,
            fontSize: 15,
            lineHeight: 21,
            marginTop: 10,
            textAlign: 'center',
        },
        button: {
            alignItems: 'center',
            backgroundColor: t.buttonPrimary,
            borderRadius: 8,
            marginTop: 14,
            paddingVertical: 12,
        },
        buttonText: {
            color: t.buttonPrimaryText,
            fontSize: 16,
            fontWeight: '600',
        },
    });
