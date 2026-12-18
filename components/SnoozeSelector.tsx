import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import { BANNER_ACTION_DEFINITIONS, type PushBackChoice } from '../scheduler/banneractions';
import { Cover } from './Cover';
import { InputLabel } from './lettering';
import { Popup, PopupButton } from './Popup';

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
            <Popup title="Snooze Reminder" quiet="Cancel" onQuiet={onCancel}>
                <InputLabel>
                    {itemLabel} — remind me again in:
                </InputLabel>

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
                    <PopupButton
                        look="quiet"
                        label={BANNER_ACTION_DEFINITIONS.skip.buttonTitle}
                        onPress={onSkip}
                    />
                ) : null}
            </Popup>
        </Cover>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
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
    });
