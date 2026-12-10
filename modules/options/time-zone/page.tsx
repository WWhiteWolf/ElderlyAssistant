// Time zone: its page on the Options sheet (Options made plug-in, Step 1).

import { StyleSheet, Text } from 'react-native';
import { OneButton } from '../../../components/OptionPageParts';
import { Theme, useTheme } from '../../../constants/Themes';
import type { OptionPageProps } from '../option-shape';
import { phoneTimeZone, type TimeZoneValue } from './meaning';

export default function TimeZonePage({ value, onChange }: OptionPageProps<TimeZoneValue>) {
    const styles = makeStyles(useTheme());
    const held = value.heldZone !== undefined;
    return (
        <>
            <OneButton
                label="Keep this zone"
                on={held}
                onPress={() => onChange(held ? {} : { heldZone: phoneTimeZone() })}
            />
            {held && <Text style={styles.zoneName}>{value.heldZone}</Text>}
        </>
    );
}

const makeStyles = (t: Theme) =>
    StyleSheet.create({
        zoneName: { fontSize: 14, color: t.mutedText },
    });
