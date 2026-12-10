import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Theme, useTheme } from '../constants/Themes';
import { listedValueOf, withOptionChange, type OptionCase, type OptionValues } from '../modules/options/all-options';
import { OPTION_PAGE_BY_ID } from '../modules/options/all-option-pages';
import type { ReminderKind } from '../modules/reminder-types';
import { comesOnceOf } from '../scheduler/translators/translate';

export default function OptionCaseBody({
    openCase,
    values,
    onValuesChange,
    kind,
    onMore,
}: {
    openCase: OptionCase;
    /** The one value store: each option's value, under its name. */
    values: OptionValues;
    onValuesChange: (next: OptionValues) => void;
    /** The kind of the reminder being edited. */
    kind: ReminderKind;
    onMore: () => void;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    // The open option's own page, from the option list. A change goes
    // through the list, so an option that shuts others out clears them when
    // it becomes complete.
    const ListedPage = OPTION_PAGE_BY_ID[openCase.id];

    return (
        <View style={styles.settingCard}>
            <View style={styles.caseBody}>
                <Text style={styles.hint}>{openCase.body}</Text>
                <TouchableOpacity onPress={onMore}>
                    <Text style={styles.moreLink}>{`More about ${openCase.name}`}</Text>
                </TouchableOpacity>
                {ListedPage && (
                    <ListedPage
                        value={listedValueOf(values, openCase.id)}
                        onChange={(next) => onValuesChange(withOptionChange(values, openCase.id, next))}
                        kind={kind}
                        comesOnce={comesOnceOf(kind)}
                    />
                )}
            </View>
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        settingCard: {
            backgroundColor: t.card,
            borderRadius: 12,
            marginHorizontal: 12,
            marginTop: 12,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
        },
        caseBody: { padding: 16, gap: 12 },
        hint: { fontSize: 16, color: t.bodyText, lineHeight: 22 },
        moreLink: { fontSize: 15, color: t.headerButton, fontWeight: '600', textDecorationLine: 'underline' },
    });
