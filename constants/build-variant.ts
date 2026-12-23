// Which build this is.
//
// The real app and the test clock build are one code. The build settings
// (`app.config.js`) put one fact in the app's config for the test clock
// build, and this is the one place the app reads it. Everything the test
// build does differently asks here.

import Constants from 'expo-constants';

/** True in the test clock build, the second app whose clock Patrick sets. */
export const TEST_CLOCK_BUILD: boolean = Constants.expoConfig?.extra?.testClock === true;
