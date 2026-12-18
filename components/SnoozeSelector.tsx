import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import type { PushBackChoice } from '../scheduler/banneractions';
import { Cover } from './Cover';

// The most buttons on one line; a longer group goes on to the next line.
const CHOICES_PER_LINE = 3;

/** The choices in lines of at most three. */
function linesOf(these: PushBackChoice[]): PushBackChoice[][] {
    const lines: PushBackChoice[][] = [];
    for (let at = 0; at < these.length; at += CHOICES_PER_LINE) {
        lines.push(these.slice(at, at + CHOICES_PER_LINE));
    }
    return lines;
}

/**
 * The Snooze pop-up: the Snooze choices, by minutes, on their lines, then the
 * Delay choices, by days, on theirs (Patrick). Each choice's name says which.
 */
export default function SnoozeSelector({
    visible,
    itemLabel,
    choices,
    onChoose,
    onSkip,
    onCancel,
}: {
    visible: boolean;
    itemLabel: string;
    choices: PushBackChoice[];
    onChoose: (choice: PushBackChoice) => void;
    /** Skip sits here, wherever Snooze is, when there is a time to skip (Patrick, 166-new). */
    onSkip?: () => void;
    onCancel: () => void;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const groups = [
        choices.filter((choice) => choice.wordCode === 'snooze'),
        choices.filter((choice) => choice.wordCode === 'delay'),
    ].filter((group) => group.length > 0);

    const buttons = (these: PushBackChoice[]) =>
        these.map((choice) => (
            <TouchableOpacity
                key={choice.label}
                style={styles.choice}
                onPress={() => onChoose(choice)}
            >
                <Text style={styles.choiceText}>{choice.label}</Text>
            </TouchableOpacity>
        ));

    return (
        <Cover visible={visible}>
            <View style={styles.modalOverlay}>
                <View style={styles.pickerModal}>
                    <Text style={styles.modalTitle}>Snooze Reminder</Text>
                    <Text style={styles.inputLabel}>
                        {itemLabel} — remind me again in:
                    </Text>

                    <View style={styles.choiceGroups}>
                        {groups.map((group) => (
                            <View key={group[0].wordCode} style={styles.choiceRows}>
                                {linesOf(group).map((line) => (
                                    <View key={line[0].label} style={styles.choiceLine}>
                                        {buttons(line)}
                                    </View>
                                ))}
                            </View>
                        ))}
                    </View>

                    {onSkip ? (
                        <TouchableOpacity style={styles.skipButton} onPress={onSkip}>
                            <Text style={styles.skipButtonText}>Skip</Text>
                        </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Cover>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        modalOverlay: {
            alignItems: 'center',
            backgroundColor: t.popupShade,
            flex: 1,
            justifyContent: 'center',
            padding: 20,
        },
        pickerModal: {
            backgroundColor: t.card,
            borderColor: t.cardBorder,
            borderRadius: 12,
            borderWidth: 0.5,
            padding: 16,
            width: '100%',
        },
        modalTitle: {
            color: t.cardTitle,
            fontSize: 18,
            fontWeight: '600',
            marginBottom: 10,
        },
        inputLabel: {
            color: t.mutedText,
            fontSize: 14,
            marginBottom: 4,
        },
        choiceGroups: {
            gap: 16,
            marginVertical: 12,
        },
        choiceRows: {
            gap: 8,
        },
        choiceLine: {
            flexDirection: 'row',
            justifyContent: 'space-between',
        },
        choice: {
            alignItems: 'center',
            backgroundColor: t.delay,
            borderRadius: 8,
            flex: 1,
            marginHorizontal: 4,
            paddingVertical: 14,
        },
        choiceText: {
            color: t.delayText,
            fontSize: 16,
            fontWeight: '600',
        },
        skipButton: {
            alignItems: 'center',
            backgroundColor: t.buttonNeutral,
            borderColor: t.buttonNeutralBorder,
            borderRadius: 8,
            borderWidth: 1,
            marginBottom: 10,
            padding: 12,
        },
        skipButtonText: {
            color: t.buttonNeutralText,
            fontSize: 16,
            fontWeight: '600',
        },
        cancelButton: {
            alignItems: 'center',
            backgroundColor: t.buttonNeutral,
            borderColor: t.buttonNeutralBorder,
            borderRadius: 8,
            borderWidth: 1,
            padding: 12,
        },
        cancelButtonText: {
            color: t.buttonNeutralText,
            fontWeight: '600',
        },
    });
