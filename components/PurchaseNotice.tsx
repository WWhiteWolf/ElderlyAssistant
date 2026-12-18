import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, AppState, StyleSheet, Text } from 'react-native';
import { useTheme } from '../constants/Themes';
import { APP_NAME } from '../constants/page-names';
import { Popup, PopupButton } from './Popup';
import {
    buyFullApp,
    closePurchaseNotice,
    isPurchaseNoticeOpen,
    refreshApplePurchase,
    watchPurchase,
} from '../modules/apple-purchase';
import { Cover } from './Cover';

const NOTICE = `Your free one month trial is over. This is when you pay. Pay $9.99 once, here in ${APP_NAME}, to keep adding and changing. Your lists stay on this phone. Reminders you already set keep going. You can back up what you already have. If you install ${APP_NAME} again, or put it on another iPhone, you can restore those lists after the purchase is on that phone.`;

/** The notice the buyer sees when adding or changing has to wait. */
export function PurchaseNotice() {
    const theme = useTheme();
    const router = useRouter();
    const [, redraw] = useState(0);
    const [paying, setPaying] = useState(false);

    useEffect(() => watchPurchase(() => redraw((n) => n + 1)), []);

    useEffect(() => {
        void refreshApplePurchase();
        const sub = AppState.addEventListener('change', (state) => {
            if (state === 'active') void refreshApplePurchase();
        });
        return () => sub.remove();
    }, []);

    const pay = async () => {
        if (paying) return;
        setPaying(true);
        const result = await buyFullApp();
        setPaying(false);
        if (result === 'failed') {
            Alert.alert('Payment', 'The payment did not go through. Nothing was changed.');
        }
    };

    if (!isPurchaseNoticeOpen()) return null;

    return (
        <Cover visible>
            <Popup>
                <Text style={[styles.body, { color: theme.bodyText }]}>{NOTICE}</Text>
                <PopupButton
                    label={paying ? 'Please wait' : 'Pay $9.99'}
                    onPress={() => { void pay(); }}
                    disabled={paying}
                    style={styles.pay}
                />
                <PopupButton
                    look="quiet"
                    label="Back up"
                    onPress={() => {
                        closePurchaseNotice();
                        router.push('/backup');
                    }}
                    style={styles.choice}
                />
                <PopupButton look="quiet" label="Not now" onPress={closePurchaseNotice} style={styles.choice} />
            </Popup>
        </Cover>
    );
}

const styles = StyleSheet.create({
    body: {
        fontSize: 16,
        lineHeight: 22,
    },
    pay: { marginTop: 16 },
    choice: { marginTop: 8 },
});
