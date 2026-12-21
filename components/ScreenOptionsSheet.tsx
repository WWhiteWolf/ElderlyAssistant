import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Cover } from './Cover';
import OptionCaseBody from './OptionCaseBody';
import { SettingCard } from './OptionPageParts';
import { HeaderButton, PageFrame, PageHeader } from './PageFrame';
import { useTheme } from '../constants/Themes';
import { PAGE_LABELS } from '../constants/page-names';
import { Theme } from '../constants/theme-colors';
import { OPTIONS_GUIDE_TEXT, type OptionCase, type OptionValues } from '../modules/options/all-options';
import type { ReminderKind } from '../modules/reminder-types';

interface SheetProps {
    cases: OptionCase[];
    values: OptionValues;
    onValuesChange: (next: OptionValues) => void;
    /** The kind of the reminder being edited. */
    kind: ReminderKind;
    startId?: string | null;
    /** Closes the sheet: Done, and Back from the top level. */
    onClose: () => void;
}

// The sheet's contents are made each time it opens, so every opening starts
// fresh: on the case named in startId, or on the list, with no explanation.
export default function ScreenOptionsSheet({ visible, ...sheet }: SheetProps & { visible: boolean }) {
    return (
        <Cover visible={visible}>
            <SheetContents {...sheet} />
        </Cover>
    );
}

function SheetContents({
    cases,
    values,
    onValuesChange,
    kind,
    startId,
    onClose,
}: SheetProps) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const [openId, setOpenId] = useState<string | null>(startId ?? null);
    // An explanation shown over the list or a case: the sheet's own Guide,
    // or the open case's "More about" (Options build sheet, Step 3).
    const [explaining, setExplaining] = useState<'guide' | 'case' | null>(null);
    const openCase = cases.find((one) => one.id === openId) ?? null;

    const explanation = explaining === 'guide'
        ? { title: 'Options Guide', text: OPTIONS_GUIDE_TEXT }
        : explaining === 'case' && openCase
            ? { title: openCase.name, text: openCase.more }
            : null;
    const goBack = () => {
        if (explaining) setExplaining(null);
        else if (openCase) setOpenId(null);
        else onClose();
    };

    return (
        <View style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={
                    <PageHeader
                        left={<HeaderButton label="Back" onPress={goBack} />}
                        title={explanation?.title ?? (openCase ? openCase.name : PAGE_LABELS.options)}
                        right={<HeaderButton label="Done" onPress={onClose} />}
                    />
                }
            >
            {explanation ? (
                <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                    <SettingCard>
                        <Text style={styles.explainText}>{explanation.text}</Text>
                    </SettingCard>
                </ScrollView>
            ) : openCase ? (
                <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
                    <OptionCaseBody
                        openCase={openCase}
                        values={values}
                        onValuesChange={onValuesChange}
                        kind={kind}
                        onMore={() => setExplaining('case')}
                    />
                </ScrollView>
            ) : (
                <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 40 }}>
                    <TouchableOpacity style={styles.guideBtn} onPress={() => setExplaining('guide')}>
                        <Text style={styles.guideBtnText}>Guide</Text>
                    </TouchableOpacity>
                    {cases.length > 0 ? (
                        <SettingCard>
                            {cases.map((one, i) => (
                                <TouchableOpacity
                                    key={one.id}
                                    style={[styles.settingRow, i > 0 && styles.settingRowBorder]}
                                    onPress={() => setOpenId(one.id)}
                                >
                                    <View style={styles.iconCircle}>
                                        <Text style={styles.tileIcon}>{one.icon}</Text>
                                    </View>
                                    <Text style={styles.settingLabel}>{one.name}</Text>
                                    <Text style={styles.settingArrow}>›</Text>
                                </TouchableOpacity>
                            ))}
                        </SettingCard>
                    ) : null}
                </ScrollView>
            )}
            </PageFrame>
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        scroll: { flex: 1 },
        settingRow: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 10,
            paddingHorizontal: 12,
        },
        settingRowBorder: {
            borderTopWidth: 0.5,
            borderTopColor: t.cardBorder,
        },
        iconCircle: {
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: t.tileCircle,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 10,
        },
        tileIcon: { fontSize: 16 },
        settingLabel: { flex: 1, fontSize: 16, color: t.cardTitle, fontWeight: '500' },
        settingArrow: { fontSize: 22, color: t.settingArrow },
        explainText: { fontSize: 17, color: t.bodyText, lineHeight: 24, padding: 16 },
        guideBtn: {
            alignSelf: 'flex-end',
            marginHorizontal: 12,
            marginTop: 12,
            borderWidth: 1,
            borderColor: t.link,
            borderRadius: 8,
            paddingVertical: 6,
            paddingHorizontal: 14,
        },
        guideBtnText: { color: t.link, fontSize: 15, fontWeight: '600' },
    });
