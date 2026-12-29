import { StyleSheet, Text, View } from 'react-native';
import { Card } from './Card';
import { LinkWords } from './lettering';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import { listedValueOf, withOptionChange, type OptionCase, type OptionValues } from '../modules/options/all-options';
import { OPTION_PAGE_BY_ID } from '../modules/options/all-option-pages';
import type { ReminderKind } from '../modules/reminder-types';
import { kindFactsOf } from '../scheduler/translators/translate';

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
        <Card atPageWidth gapAbove>
            <View style={styles.caseBody}>
                <Text style={styles.hint}>{openCase.body}</Text>
                <LinkWords onPress={onMore}>{`More about ${openCase.name}`}</LinkWords>
                {ListedPage && (
                    <ListedPage
                        value={listedValueOf(values, openCase.id)}
                        onChange={(next) => onValuesChange(withOptionChange(values, openCase.id, next))}
                        kindFacts={kindFactsOf(kind)}
                    />
                )}
            </View>
        </Card>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        caseBody: { padding: 16, gap: 12 },
        hint: { fontSize: 16, color: t.bodyText, lineHeight: 22 },
    });
