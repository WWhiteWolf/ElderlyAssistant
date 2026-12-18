import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Popup, PopupButton } from '../components/Popup';
import { PAGE_LABELS } from '../constants/page-names';

type Stage = 'repeat' | 'every' | 'kind';

/** Helper — a transparent route so New can sit above it on the stack. */
export default function WhereScreen() {
    const router = useRouter();
    const [stage, setStage] = useState<Stage>('repeat');

    const close = () => router.back();

    const cancel = () => {
        if (stage === 'every' || stage === 'kind') setStage('repeat');
        else close();
    };

    const openForm = (kind: string) => {
        router.push({
            pathname: '/item-edit',
            params: {
                kind,
                viaHelper: '1',
            },
        } as Href);
    };

    let title = '';
    let choices: { label: string; onPress: () => void }[] = [];

    if (stage === 'repeat') {
        title = 'Does this item repeat?';
        choices = [
            { label: 'Yes', onPress: () => setStage('every') },
            { label: 'No', onPress: () => setStage('kind') },
        ];
    } else if (stage === 'every') {
        title = 'How often does this come round?';
        choices = [
            { label: PAGE_LABELS.daily, onPress: () => openForm('daily') },
            { label: PAGE_LABELS.weekly, onPress: () => openForm('weekly') },
            { label: PAGE_LABELS.monthly, onPress: () => openForm('monthly') },
            { label: PAGE_LABELS.quarterly, onPress: () => openForm('quarterly') },
            { label: PAGE_LABELS.yearly, onPress: () => openForm('yearly') },
            { label: 'For a birthday reminder', onPress: () => openForm('birthdays') },
        ];
    } else {
        title =
            "If it has a date and time, like a doctor's visit, that is Appointment. If it is something you want to do someday, with no date, that is Bucket List.";
        choices = [
            { label: 'Appointment', onPress: () => openForm('appointments') },
            { label: PAGE_LABELS.bucketlist, onPress: () => openForm('bucketlist') },
        ];
    }

    return (
        <Popup title={title} heightLimit="90%" quiet="Cancel" onQuiet={cancel}>
            <ScrollView
                style={stage === 'kind' ? styles.scroll : undefined}
                contentContainerStyle={styles.scrollBody}
                keyboardShouldPersistTaps="handled"
            >
                {choices.map((choice) => (
                    <PopupButton
                        key={choice.label}
                        label={choice.label}
                        onPress={choice.onPress}
                        style={styles.choice}
                    />
                ))}
            </ScrollView>
        </Popup>
    );
}

const styles = StyleSheet.create({
    scroll: {
        flexGrow: 0,
    },
    scrollBody: {
        flexGrow: 1,
    },
    choice: { marginBottom: 8 },
});
