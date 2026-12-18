import * as Notifications from 'expo-notifications';
import { Stack, useRootNavigationState, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { AppState, Alert, Platform } from 'react-native';
import { ThemeProvider, useThemeControls } from '../constants/Themes';
import { AppOrientationProvider } from '../components/AppOrientation';
import { CoverRoot } from '../components/Cover';
import { PurchaseNotice } from '../components/PurchaseNotice';
import { typedDateStore } from '../modules/options/holidays/holiday-dates';
import { showNewYearNotice } from '../modules/options/holidays/new-year-notice';
import { alertShowingNow, pagesOpenAre } from '../modules/alert-showing';
import { refreshApplePurchase } from '../modules/apple-purchase';
import { NOT_SAVED_TITLE, TRY_AGAIN, notSavedIsSaidBy, tapOn } from '../modules/not-saved';
import { appLog } from '../modules/app-log';
import { pageOfAlert } from '../modules/own-page';
import { phoneStorage } from '../modules/phone-storage';
import {
    markReminderDone,
    recordEarlyOk,
    skipReminder,
    snoozeReminder,
} from '../modules/reminder-items';
import {
  bannerActionOf,
  bannerActionsOf,
  bannerButtonsCodeOf,
  bannerButtonsCodes,
  pushBackStampOf,
  retiredButtonsCodesOf,
} from '../scheduler/banneractions';
import { showHealthNotice } from '../scheduler/notice';
import {
  persistedResponseChecker,
  responseWaitsForOpening,
  rootOpeningCycle,
} from '../scheduler/opening';
import { runScheduler } from '../scheduler/scheduler';
import { readDueAt, readTrigger } from '../scheduler/types';

/**
 * When the alert spoke: the moment the scheduler set it for, which it carries,
 * or else the moment the phone delivered it.
 */
function alertFiredAt(response: Notifications.NotificationResponse): number {
  const data = response.notification.request.content.data as Record<string, unknown> | undefined;
  const fires = readTrigger(data?.fires);
  if (fires) return fires.at;
  return response.notification.date * 1000;
}

const LIST_PAGE = { headerShown: false, gestureEnabled: false, fullScreenGestureEnabled: false } as const;

// Pages drawn over the page that opened them, which stays in view behind.
const SEE_THROUGH_PAGES = ['holiday-dates', 'where'];
const SEE_THROUGH_PAGE = {
  headerShown: false,
  presentation: 'transparentModal',
  contentStyle: { backgroundColor: 'transparent' },
  animation: 'fade',
} as const;

Notifications.setNotificationHandler({
  handleNotification: async () => alertShowingNow(),
});

// The launch picture stays up until the saved look has been read, so the
// first page drawn already has the person's own colors and a dark theme
// never flashes light. It is let go in RootHousing, the moment the look is
// on. The look is always read to an answer, saved or the app's own, so the
// picture cannot stay up for good.
void SplashScreen.preventAutoHideAsync().catch(() => {
  // The picture is already held or already gone; either way the opening
  // goes on.
});

function RootHousing() {
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const { preferencesReady } = useThemeControls();
  const housingReady = preferencesReady && rootNavigationState?.key != null;
  const [openingReady, setOpeningReady] = useState(false);
  const response = Notifications.useLastNotificationResponse();
  const appStateRef = useRef(AppState.currentState);
  const firstNoticeEnabledRef = useRef(true);
  const initialOpeningStartedRef = useRef(false);
  const openingCycleRef = useRef<ReturnType<typeof rootOpeningCycle> | null>(null);
  const responseCheckerRef = useRef<((key: string) => Promise<boolean>) | null>(null);
  if (!openingCycleRef.current) {
    openingCycleRef.current = rootOpeningCycle();
  }
  if (!responseCheckerRef.current) {
    responseCheckerRef.current = persistedResponseChecker(phoneStorage);
  }
  const openingCycle = openingCycleRef.current;
  const shouldHandleResponse = responseCheckerRef.current;

  // The saved look is on; the launch picture can go.
  useEffect(() => {
    if (!preferencesReady) return;
    void SplashScreen.hideAsync().catch(() => {
      // Already gone; nothing to let go of.
    });
  }, [preferencesReady]);

  // How the app says that something the person did was not saved. An alert's
  // button can work with the app closed, so it waits until the app is in front
  // and the opening has said what it has to say.
  useEffect(() => {
    notSavedIsSaidBy((words) => new Promise((resolve) => {
      void openingCycle.releaseInFront(() => {
        Alert.alert(
          NOT_SAVED_TITLE,
          words,
          [
            { text: TRY_AGAIN, onPress: () => resolve(true) },
            { text: 'OK', onPress: () => resolve(false) },
          ],
          { cancelable: false },
        );
      });
    }));
  }, [openingCycle]);

  // Finish the one-time launch preparation before either the ordinary opening
  // or a banner body tap can begin the shared sequence.
  useEffect(() => {
    if (!housingReady) return;

    let cancelled = false;

    void (async () => {
      // The holiday dates the person typed, read before the first scheduler
      // run, so every reminder is armed with them. While they cannot be read,
      // each opening reads them again (`scheduler/opening.ts`).
      await typedDateStore.read();
      if (cancelled) return;

      const { status } = await Notifications.requestPermissionsAsync();
      if (cancelled) return;
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please enable notifications in settings.');
      }
      firstNoticeEnabledRef.current = status === 'granted';
      setOpeningReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [housingReady]);

  // The root housing owns one ordered opening path. It starts only after the
  // saved appearance, root navigator and launch preparation are ready, and it
  // runs again on every genuine return from the background.
  useEffect(() => {
    if (!openingReady) return;

    // The opening's work, the same at every opening but for the health notice
    // on the first launch.
    const openingWork = (health: () => Promise<void>) => ({
      askApplePurchase: () => { void refreshApplePurchase(); },
      logOpened: () => appLog.opened(Date.now()),
      readHolidayDates: typedDateStore.readWhileUnread,
      runScheduler,
      showHealthNotice: health,
      showNewYearNotice,
    });

    appStateRef.current = AppState.currentState;
    const sub = AppState.addEventListener('change', (next) => {
      if (next.match(/inactive|background/)) {
        openingCycle.prepareForNext();
      }
      if (
        appStateRef.current.match(/inactive|background/)
        && next === 'active'
      ) {
        void openingCycle.begin(openingWork(showHealthNotice));
      }
      appStateRef.current = next;
    });

    if (!initialOpeningStartedRef.current) {
      initialOpeningStartedRef.current = true;
      void openingCycle.begin(
        // The existing permission alert already speaks on a denied first launch.
        openingWork(firstNoticeEnabledRef.current ? showHealthNotice : async () => {}),
        AppState.currentState !== 'background',
      );
    }

    return () => {
      sub.remove();
    };
  }, [openingCycle, openingReady]);

  // Register the banner categories once. Category ids have no
  // ':' or '-' per Expo's rules.
  useEffect(() => {
    // Register the categories SEQUENTIALLY (await each). Expo registers a
    // category via a read-modify-write of the whole category set; firing them
    // concurrently can race on a cold first-launch cache and drop some
    // on the device. Awaiting each call makes every read-modify-write finish
    // before the next begins.
    (async () => {
      for (const categoryCode of bannerButtonsCodes()) {
        const actions = bannerActionsOf(categoryCode).map((actionDefinition) => ({
          identifier: actionDefinition.actionCode,
          buttonTitle: actionDefinition.buttonTitle,
          ...(actionDefinition.leavesAppClosedBit
            ? { options: { opensAppToForeground: false } }
            : {}),
        }));
        await Notifications.setNotificationCategoryAsync(categoryCode, actions);
      }
      // Then forget any set the phone still holds that is no longer ours,
      // one at a time for the same reason.
      const held = await Notifications.getNotificationCategoriesAsync();
      for (const retiredCode of retiredButtonsCodesOf(held.map((one) => one.identifier))) {
        await Notifications.deleteNotificationCategoryAsync(retiredCode);
      }
    })();
  }, []);

  useEffect(() => {
    if (!response) return;

    const action = response.actionIdentifier;
    const bodyTap = action === Notifications.DEFAULT_ACTION_IDENTIFIER;
    const categoryCode = bodyTap
      ? undefined
      : bannerButtonsCodeOf(response.notification.request.content.categoryIdentifier);
    const actionDefinition = categoryCode
      ? bannerActionOf(categoryCode, action)
      : undefined;
    if (!bodyTap && !actionDefinition) return;

    // A body tap and every action that opens Memory wait until the root can
    // safely house them. OK and Skip keep their closed-app behavior.
    const opensMemory = responseWaitsForOpening(
      bodyTap,
      actionDefinition?.leavesAppClosedBit,
    );
    if (opensMemory && !openingReady) return;

    const notifId = response.notification.request.identifier;
    // Dedupe per (notification, action) so we don't re-handle on every re-render.
    // Expo can still hand back the last tap after the app has died, so the last
    // tap is also written down.
    const handledKey = `${notifId}:${action}`;

    void (async () => {
      if (!(await shouldHandleResponse(handledKey))) return;

      const data = response.notification.request.content.data;

      // A plain body tap joins the root opening sequence. Its page is not
      // opened until rollover, scheduling and the notice have all finished.
      if (bodyTap) {
        const page = pageOfAlert(data);
        if (page === null) return;
        await openingCycle.releaseAfterCurrent(() => router.push(page));
        return;
      }

      if (!categoryCode || !actionDefinition) return;

      // How this tap is named if it cannot be saved.
      const what = typeof data?.label === 'string'
        ? tapOn(actionDefinition.buttonTitle, data.label)
        : undefined;

      // The time its alert was sent for, which the alert carries.
      const dueAt = readDueAt(data?.dueAt);

      // OK acknowledges. On an early reminder it is also written down,
      // so the "Coming up" line clears (piece 6). Then accepts the shifted
      // last day and changes nothing.
      if (actionDefinition.effectCode === 'acknowledge') {
        const okItemId = data?.itemId as string | undefined;
        if (okItemId) {
          void appLog.itemLine({
            at: Date.now(),
            id: okItemId,
            name: typeof data?.label === 'string' ? data.label : '',
            what: 'ok',
            ...(dueAt === null ? {} : { due: dueAt }),
            from: 'alert',
          });
          await recordEarlyOk(okItemId, alertFiredAt(response), dueAt, data?.earlyReminderBit === true, what);
        }
        return;
      }
      if (actionDefinition.effectCode === 'keepShiftedDay') return;

      // Each button acts on that time. The door it goes through says whether
      // it is still there to act on: an old alert, or a second tap, changes
      // nothing.
      const itemId = data?.itemId as string | undefined;
      if (!itemId || dueAt === null) return;

      if (actionDefinition.effectCode === 'done') {
        await markReminderDone(itemId, dueAt, 'alert', what);
        return;
      }

      if (actionDefinition.effectCode === 'skip') {
        await skipReminder(itemId, dueAt, 'alert', what);
        return;
      }

      const calculationCode = actionDefinition.pushBackCalculationCode;
      const wordCode = actionDefinition.pushBackWordCode;
      if (!calculationCode || !wordCode) return;
      await snoozeReminder(itemId, {
        wordCode,
        stampAt: (from, item) => pushBackStampOf(calculationCode, from, item),
      }, dueAt, 'alert', what);
    })().catch(() => {
      // A response failure must not take down the root housing.
    });
  }, [openingCycle, openingReady, response, router, shouldHandleResponse]);

  return (
    <CoverRoot>
    <PurchaseNotice />
    <Stack
      screenOptions={{ orientation: Platform.OS === 'android' ? 'portrait_up' : 'default', gestureEnabled: false, fullScreenGestureEnabled: false }}
      screenListeners={{
        state: (change) => pagesOpenAre(change.data.state.routes.map((page) => page.name), SEE_THROUGH_PAGES),
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="home" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ headerShown: false }} />
      <Stack.Screen name="backup" options={{ headerShown: false }} />
      <Stack.Screen name="user-guide" options={{ headerShown: false }} />
      <Stack.Screen name="reminders" options={{ headerShown: false }} />
      <Stack.Screen name="calendar" options={{ headerShown: false }} />
      {SEE_THROUGH_PAGES.map((name) => (
        <Stack.Screen key={name} name={name} options={SEE_THROUGH_PAGE} />
      ))}
      <Stack.Screen name="daily" options={LIST_PAGE} />
      <Stack.Screen name="item-edit" options={{ headerShown: false }} />
      <Stack.Screen name="weekly" options={LIST_PAGE} />
      <Stack.Screen name="monthly" options={LIST_PAGE} />
      <Stack.Screen name="quarterly" options={LIST_PAGE} />
      <Stack.Screen name="yearly" options={LIST_PAGE} />
      <Stack.Screen name="appointments" options={LIST_PAGE} />
      <Stack.Screen name="birthdays" options={LIST_PAGE} />
      <Stack.Screen name="bucketlist" options={LIST_PAGE} />
      <Stack.Screen name="log" options={{ headerShown: false }} />
    </Stack>
    </CoverRoot>
  );
}

export default function RootLayout() {
  return (
    <AppOrientationProvider>
    <ThemeProvider>
    <RootHousing />
    </ThemeProvider>
    </AppOrientationProvider>
  );
}