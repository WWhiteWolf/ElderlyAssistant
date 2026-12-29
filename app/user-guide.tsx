import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type ScrollViewInstance, type TextStyle } from 'react-native';
import { HeaderButton, PageFrame, PageHeader } from '../components/PageFrame';
import { PAGE_LABELS } from '../constants/page-names';
import { useTheme } from '../constants/Themes';
import { Theme } from '../constants/theme-colors';
import { USER_GUIDE_BLOCKS } from '../constants/user-guide';
import { asParam } from '../modules/page-params';

/** Draw **this** as heavier type. The working Guide and the in-app copy use the same marks. */
function GuideMarkedText({ text, style }: { text: string; style: TextStyle }) {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return (
        <Text style={style}>
            {parts.map((part, index) => {
                if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                    return (
                        <Text key={index} style={{ fontWeight: '700' }}>
                            {part.slice(2, -2)}
                        </Text>
                    );
                }
                return <Text key={index}>{part}</Text>;
            })}
        </Text>
    );
}

export default function UserGuideScreen() {
    const router = useRouter();
    const theme = useTheme();
    const styles = makeStyles(theme);
    // A page that sends someone here for one section hands its heading as
    // `section`, and the Guide opens with that heading at the top. Handed
    // none, or a heading the Guide does not have, it opens at its beginning.
    const { section } = useLocalSearchParams<{ section?: string | string[] }>();
    const openAt = asParam(section);
    const scroll = useRef<ScrollViewInstance>(null);
    const hasOpenedThere = useRef(false);

    // The heading's place is known once the page is laid out. The Guide goes
    // there once: a later laying out, as when the phone is turned, leaves the
    // page where the person has read to.
    const goToWhenLaidOut = (event: LayoutChangeEvent) => {
        if (hasOpenedThere.current) return;
        hasOpenedThere.current = true;
        scroll.current?.scrollTo({ y: event.nativeEvent.layout.y, animated: false });
    };

    return (
        <View style={styles.container}>
            <PageFrame
                headerColor={theme.header}
                header={
                    <PageHeader
                        left={<HeaderButton label="Back" onPress={() => router.back()} />}
                        title={PAGE_LABELS.userGuide}
                    />
                }
            >
                <ScrollView ref={scroll} contentContainerStyle={styles.body}>
                    {USER_GUIDE_BLOCKS.map((block, index) => {
                        if (block.type === 'heading') {
                            return (
                                <Text
                                    key={index}
                                    style={styles.heading}
                                    onLayout={block.text === openAt ? goToWhenLaidOut : undefined}
                                >
                                    {block.text}
                                </Text>
                            );
                        }
                        if (block.type === 'paragraph') {
                            return (
                                <GuideMarkedText key={index} text={block.text} style={styles.paragraph} />
                            );
                        }
                        if (block.type === 'lines') {
                            return (
                                <View key={index} style={styles.lines}>
                                    {block.items.map((one) => (
                                        <GuideMarkedText key={one} text={one} style={styles.line} />
                                    ))}
                                </View>
                            );
                        }
                        return (
                            <View key={index} style={styles.bullets}>
                                {block.items.map((one, itemIndex) => (
                                    <View
                                        key={`${one.text}-${itemIndex}`}
                                        style={[
                                            styles.bulletRow,
                                            { paddingLeft: 8 + (one.level ?? 0) * 20 },
                                        ]}
                                    >
                                        <Text style={styles.bulletMark}>•</Text>
                                        <GuideMarkedText text={one.text} style={styles.bulletText} />
                                    </View>
                                ))}
                            </View>
                        );
                    })}
                </ScrollView>
            </PageFrame>
        </View>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: t.pageBackground },
        body: { padding: 20, paddingBottom: 40 },
        heading: {
            fontSize: 20,
            fontWeight: '600',
            color: t.cardTitle,
            marginTop: 8,
            marginBottom: 10,
        },
        paragraph: {
            fontSize: 17,
            color: t.bodyText,
            lineHeight: 24,
            marginBottom: 16,
        },
        lines: { marginBottom: 16, paddingLeft: 12 },
        line: {
            fontSize: 17,
            color: t.bodyText,
            lineHeight: 24,
            marginBottom: 4,
        },
        bullets: { marginBottom: 16 },
        bulletRow: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            marginBottom: 6,
        },
        bulletMark: {
            fontSize: 17,
            color: t.bodyText,
            lineHeight: 24,
            marginRight: 8,
        },
        bulletText: {
            flex: 1,
            fontSize: 17,
            color: t.bodyText,
            lineHeight: 24,
        },
    });
