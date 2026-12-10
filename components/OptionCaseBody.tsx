import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import HolidaysCaseBody from './HolidaysCaseBody';
import { Theme, useTheme } from '../constants/Themes';
import { type OptionCase, type OptionSettings } from '../modules/option-cases';
import { listedValueOf, withOptionChange, type OptionValues } from '../modules/options/all-options';
import { OPTION_PAGE_BY_ID } from '../modules/options/all-option-pages';
import type { ReminderKind } from '../modules/reminder-types';

export default function OptionCaseBody({
    openCase,
    settings,
    onChange,
    values,
    onValuesChange,
    kind,
    onMore,
}: {
    openCase: OptionCase;
    settings: OptionSettings;
    onChange: (next: OptionSettings) => void;
    /** The one value store, for the options moved into folders of their own. */
    values: OptionValues;
    onValuesChange: (next: OptionValues) => void;
    /** The kind of the reminder being edited. */
    kind: ReminderKind;
    onMore: () => void;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    // The open option's own page, when it is on the option list. The block
    // below is for the option not yet moved.
    // A change goes through the list, so an option that shuts others out
    // clears them when it becomes complete.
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
                    />
                )}
                {openCase.id === 'holidays' && (
                    <HolidaysCaseBody
                        settings={settings}
                        onChange={onChange}
                        ownDaysOnce={kind === 'appointments'}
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
