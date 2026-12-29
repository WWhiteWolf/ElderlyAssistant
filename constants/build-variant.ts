// Which build this is.
//
// The real app and the test clock build are one code. The build settings
// (`app.config.js`) put one fact in the app's config for the test clock
// build, and this is the one place the app reads it. Everything the test
// build does differently asks here. The app's version and the build's own
// number are read here too, once, for the foot of Settings and for the file
// sent with the App's log.

import * as Application from 'expo-application';
import Constants from 'expo-constants';

/** True in the test clock build, the second app whose clock Patrick sets. */
export const TEST_CLOCK_BUILD: boolean = Constants.expoConfig?.extra?.testClock === true;

/**
 * The version the app itself carries: the project's own, or the binary's.
 * Empty when neither is known, so nothing shows a made-up number.
 */
export const APP_VERSION: string = Constants.expoConfig?.version ?? Application.nativeApplicationVersion ?? '';

/** The build's own number, such as 153, or nothing when the phone gives none. */
export const BUILD_NUMBER: string | null = Application.nativeBuildVersion;
