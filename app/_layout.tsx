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
import { alertShowingNow } from '../modules/alert-showing';
import { pagesOpenAre } from '../modules/new-or-edit-open';
import { refreshApplePurchase } from '../modules/apple-purchase';
import { NOT_SAVED_TITLE, TRY_AGAIN, notSavedIsSaidBy } from '../modules/not-saved';
import { appNow } from '../constants/app-clock';
import { appLog } from '../modules/app-log';
import { phoneStorage } from '../modules/phone-storage';
import { readTestClock } from '../modules/test-clock';
import {
    markReminderDone,
    recordEarlyOk,
    skipReminder,
    snoozeReminder,
} from '../modules/reminder-items';
import {
  bannerActionsOf,
  bannerButtonsCodes,
  retiredButtonsCodesOf,
} from '../scheduler/banneractions';
import { bannerTapMeaningOf, bannerTapWork, type BannerTap } from '../scheduler/bannertap';
import { showHealthNotice } from '../scheduler/notice';
import {
  persistedResponseChecker,
  rootOpeningCycle,
} from '../scheduler/opening';
import { keepTappedAlertOnList, runScheduler } from '../scheduler/scheduler';

// Pages drawn over the page that opened them, which stays in view behind.
const SEE_THROUGH_PAGES = ['holiday-dates', 'helper'];
const SEE_THROUGH_PAGE = {
  presentation: 'transparentModal',
  contentStyle: { backgroundColor: 'transparent' },
  animation: 'fade',
} as const;

Notifications.setNotificationHandler({
  handleNotification: async () => alertShowingNow(),
});

// The launch picture stays up until the saved look and the app's clock have
// been read, so the first page drawn already has the person's own colors and
// a dark theme never flashes light. It is let go in RootHousing, the moment
// the look is on and the clock is read. The look is always read to an answer,
// saved or the app's own, and the clock's read always ends, so the picture
// cannot stay up for good.
void SplashScreen.preventAutoHideAsync().catch(() => {
  // The picture is already held or already gone; either way the opening
  // goes on.
});

// One opening cycle and one tap checker for the whole run of the app, made
// as the file loads. The cycle keeps every opening's steps in order; the
// checker keeps one alert tap from being handled twice.
const openingCycle = rootOpeningCycle();
const shouldHandleResponse = persistedResponseChecker(phoneStorage);

/** Whether the phone has the app out of view: on its way out, or in the background. */
function appIsAway(state: string | null | undefined): boolean {
  return state === 'inactive' || state === 'background';
}

function RootHousing() {
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const { preferencesReady } = useThemeControls();
  const [clockReady, setClockReady] = useState(false);
  const housingReady = preferencesReady && clockReady && rootNavigationState?.key != null;
  const [openingReady, setOpeningReady] = useState(false);
  const response = Notifications.useLastNotificationResponse();
  const appStateRef = useRef(AppState.currentState);
  const initialOpeningStartedRef = useRef(false);

  // The app's clock is read before anything draws or asks the time. In the
  // real app there is nothing to read, and this is over at once.
  useEffect(() => {
    void readTestClock().finally(() => setClockReady(true));
  }, []);

  // The saved look is on and the clock is read; the launch picture can go.
  useEffect(() => {
    if (!preferencesReady || !clockReady) return;
    void SplashScreen.hideAsync().catch(() => {
      // Already gone; nothing to let go of.
    });
  }, [preferencesReady, clockReady]);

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
  }, []);

  // Finish the one-time launch preparation before either the ordinary opening
  // or a banner body tap can begin the shared sequence.
  useEffect(() => {
    if (!housingReady) return;

    let cancelled = false;

    void (async () => {
      // The holiday dates the person typed, read before the opening begins,
      // so every reminder the opening sets is armed with them. An alert button
      // answered with the app closed does not wait for the opening, so it can
      // run sooner. While the dates cannot be read, each opening reads them
      // again (`scheduler/opening.ts`).
      await typedDateStore.read();
      if (cancelled) return;

      // Permission is asked for before the opening begins, so the first
      // scheduler run already knows the answer. When it is denied, that run
      // writes the fault, and the one notice speaks of it with any missed
      // reminders under it (finding 117); no separate pop-up speaks here.
      await Notifications.requestPermissionsAsync();
      if (cancelled) return;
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

    // The opening's work, the same at every opening.
    const openingWork = {
      askApplePurchase: () => { void refreshApplePurchase(); },
      logOpened: () => appLog.opened(appNow()),
      readHolidayDates: typedDateStore.readWhileUnread,
      runScheduler,
      showHealthNotice,
      showNewYearNotice,
    };

    appStateRef.current = AppState.currentState;
    const sub = AppState.addEventListener('change', (next) => {
      if (appIsAway(next)) {
        openingCycle.prepareForNext();
      }
      if (
        appIsAway(appStateRef.current)
        && next === 'active'
      ) {
        void openingCycle.begin(openingWork);
      }
      appStateRef.current = next;
    });

    if (!initialOpeningStartedRef.current) {
      initialOpeningStartedRef.current = true;
      void openingCycle.begin(openingWork, AppState.currentState !== 'background');
    }

    return () => {
      sub.remove();
    };
  }, [openingReady]);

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

    // The tap's plain facts. What a tap does lives in
    // `scheduler/bannertap.ts`, where the Mac tests reach it; this file only
    // passes the tap along.
    const tap: BannerTap = {
      bodyTapBit: response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER,
      actionCode: response.actionIdentifier,
      categoryName: response.notification.request.content.categoryIdentifier ?? undefined,
      carried: response.notification.request.content.data as Record<string, unknown> | undefined,
      deliveredAt: response.notification.date * 1000,
    };
    const meaning = bannerTapMeaningOf(tap);
    if (!meaning) return;

    // A body tap and every action that opens Memory wait until the root can
    // safely house them. OK and Skip keep their closed-app behavior.
    if (meaning.opensMemoryBit && !openingReady) return;

    // Dedupe per (notification, action) so we don't re-handle on every re-render.
    // Expo can still hand back the last tap after the app has died, so the last
    // tap is also written down.
    const handledKey = `${response.notification.request.identifier}:${response.actionIdentifier}`;

    void (async () => {
      if (!(await shouldHandleResponse(handledKey))) return;

      await bannerTapWork(tap, {
        markReminderDone,
        recordEarlyOk,
        skipReminder,
        snoozeReminder,
        // A plain body tap joins the root opening sequence. Its page is not
        // opened until rollover, scheduling and the notice have all finished.
        afterOpening: openingCycle.releaseAfterCurrent,
        openPage: (page) => router.push(page),
        keepAlertOnList: () => keepTappedAlertOnList(response.notification),
      });
    })().catch(() => {
      // A response failure must not take down the root housing.
    });
  }, [openingReady, response, router]);

  return (
    <CoverRoot>
    <PurchaseNotice />
    {/* Every page draws its own header and none slides away, said once for
        all of them. Only the two pages drawn over their opener need settings
        of their own; every other page is its file, with nothing to add. */}
    {clockReady && (
      <Stack
        screenOptions={{ headerShown: false, orientation: Platform.OS === 'android' ? 'portrait_up' : 'default', gestureEnabled: false, fullScreenGestureEnabled: false }}
        screenListeners={{
          state: (change) => pagesOpenAre(change.data.state.routes.map((page) => page.name), SEE_THROUGH_PAGES),
        }}
      >
        {SEE_THROUGH_PAGES.map((name) => (
          <Stack.Screen key={name} name={name} options={SEE_THROUGH_PAGE} />
        ))}
      </Stack>
    )}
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