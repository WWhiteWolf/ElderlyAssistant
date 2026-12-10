import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Cover } from './Cover';
import OptionCaseBody from './OptionCaseBody';
import { HeaderButton, PageFrame } from './PageFrame';
import { Theme, useTheme } from '../constants/Themes';
import { OPTIONS_GUIDE_TEXT, type OptionCase, type OptionSettings } from '../modules/option-cases';
import type { OptionValues } from '../modules/options/all-options';
import type { ReminderKind } from '../modules/reminder-types';

export default function ScreenOptionsSheet({
    visible,
    cases,
    settings,
    onChange,
    values,
    onValuesChange,
    kind,
    startId,
    warning,
    onClose,
    onDone,
}: {
    visible: boolean;
    cases: OptionCase[];
    settings: OptionSettings;
    onChange: (next: OptionSettings) => void;
    values: OptionValues;
    onValuesChange: (next: OptionValues) => void;
    /** The kind of the reminder being edited. */
    kind: ReminderKind;
    startId?: string | null;
    warning?: string;
    onClose: () => void;
    onDone: () => void;
}) {
    const theme = useTheme();
    const styles = makeStyles(theme);
    const [openId, setOpenId] = useState<string | null>(null);
    // An explanation shown over the list or a case: the sheet's own Guide,
    // or the open case's "More about" (Options build sheet, Step 3).
    const [explaining, setExplaining] = useState<'guide' | 'case' | null>(null);
    const openCase = cases.find((one) => one.id === openId) ?? null;

    useEffect(() => {
        setExplaining(null);
        if (!visible) setOpenId(null);
        else setOpenId(startId ?? null);
    }, [visible, startId]);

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
        <Cover visible={visible}>
                <View style={styles.container}>
                    <PageFrame
                        headerColor={theme.header}
                        header={
                            <View style={styles.header}>
                                <HeaderButton onPress={goBack}>
                                    <Text style={styles.headerBtnText}>Back</Text>
                                </HeaderButton>
                                <Text style={styles.title}>{explanation?.title ?? (openCase ? openCase.name : 'Options')}</Text>
                                <HeaderButton onPress={onDone}>
                                    <Text style={styles.headerBtnText}>Done</Text>
                                </HeaderButton>
                            </View>
                        }
                    >
                    {explanation ? (
                        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                            <View style={styles.settingCard}>
                                <Text style={styles.explainText}>{explanation.text}</Text>
                            </View>
                        </ScrollView>
                    ) : openCase ? (
                        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
                            <OptionCaseBody
                                openCase={openCase}
                                settings={settings}
                                onChange={onChange}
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
                            {warning ? (
                                <View style={styles.settingCard}>
                                    <Text style={styles.warningText}>{warning}</Text>
                                </View>
                            ) : null}
                            {cases.length > 0 ? (
                                <View style={styles.settingCard}>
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
                                </View>
                            ) : null}
                        </ScrollView>
                    )}
                    </PageFrame>
                </View>
        </Cover>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        header: {
            paddingTop: 20,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            paddingBottom: 8,
        },
        title: {
            fontSize: 24,
            fontWeight: '500',
            color: t.titleText,
            fontStyle: 'italic',
            fontFamily: 'Georgia',
            flex: 1,
            textAlign: 'center',
        },
        headerBtnText: { color: t.headerButton, fontSize: 13, fontWeight: '600' },
        scroll: { flex: 1 },
        settingCard: {
            backgroundColor: t.card,
            borderRadius: 12,
            marginHorizontal: 12,
            marginTop: 12,
            borderWidth: 0.5,
            borderColor: t.cardBorder,
        },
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
        warningText: { fontSize: 16, color: t.bodyText, lineHeight: 22, padding: 16 },
        explainText: { fontSize: 17, color: t.bodyText, lineHeight: 24, padding: 16 },
        guideBtn: {
            alignSelf: 'flex-end',
            marginHorizontal: 12,
            marginTop: 12,
            borderWidth: 1,
            borderColor: t.headerButton,
            borderRadius: 8,
            paddingVertical: 6,
            paddingHorizontal: 14,
        },
        guideBtnText: { color: t.headerButton, fontSize: 15, fontWeight: '600' },
    });
