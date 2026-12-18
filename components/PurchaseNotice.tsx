import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useTheme } from '../constants/Themes';
import { APP_NAME } from '../constants/page-names';
import { Popup, PopupButton } from './Popup';
import {
    buyFullApp,
    closePurchaseNotice,
    isPurchaseNoticeOpen,
    priceShownNow,
    watchPurchase,
} from '../modules/apple-purchase';
import { Cover } from './Cover';

/** The notice's words, around the price as Apple last gave it. */
const noticeWords = (price: string) =>
    `Your free one month trial is over. This is when you pay. Pay ${price} once, here in ${APP_NAME}, to keep adding and changing. Your lists stay on this phone. Reminders you already set keep going. You can back up what you already have. If you install ${APP_NAME} again, or put it on another iPhone, you can restore those lists after the purchase is on that phone.`;

/** The notice the buyer sees when adding or changing has to wait. It only shows; the opening sequence is what asks Apple. */
export function PurchaseNotice() {
    const theme = useTheme();
    const router = useRouter();
    const [, redraw] = useState(0);
    const [paying, setPaying] = useState(false);

    useEffect(() => watchPurchase(() => redraw((n) => n + 1)), []);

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

    const price = priceShownNow();

    return (
        <Cover visible>
            <Popup>
                <Text style={[styles.body, { color: theme.bodyText }]}>{noticeWords(price)}</Text>
                <PopupButton
                    label={paying ? 'Please wait' : `Pay ${price}`}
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
