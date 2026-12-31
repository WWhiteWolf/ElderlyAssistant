// Run every test in the scheduler.
//
// On the Mac, from the project folder:
//
//     node --experimental-strip-types scheduler/tests/run-all.ts
//
// It takes about a second, needs no build, no simulator and no phone, and
// prints a PASS or FAIL line per test with a count at the end.
//
// As more of the scheduler is written, each part's tests get a line here.

import { report } from './runner.ts';
import { runReconcileTests } from './reconcile.test.ts';
import { runDailyResetTests } from './dailyreset.test.ts';
import { runQueueViewTests } from './queueview.test.ts';
import { runDatesTests } from './dates.test.ts';
import { runThemeColorsTests } from './theme-colors.test.ts';
import { runHealthTests } from './health.test.ts';
import { runMissCandidateTests } from './miss-candidates.test.ts';
import { runArmDepthTests } from './armdepth.test.ts';
import { runTranslatorCadenceTests } from './translatorcadence.test.ts';
import { runTypedDateTests } from './typeddates.test.ts';
import { runAssembleFormTests } from './assembleform.test.ts';
import { runAdvanceDatedTests } from './advancedated.test.ts';
import { runBirthYearTests } from './birthyear.test.ts';
import { runLeadMomentsTests } from './leadmoments.test.ts';
import { runHolidayTests } from './holidays.test.ts';
import { runNewYearTests } from './newyear.test.ts';
import { runOptionSheetTests } from './optionsheet.test.ts';
import { runOptionFolderTests } from './optionfolders.test.ts';
import { runFlexibleOptionTests } from './flexibleoption.test.ts';
import { runWhenMissedOptionTests } from './whenmissedoption.test.ts';
import { runMonthlyPairOptionTests } from './monthlypairoption.test.ts';
import { runHolidaysOptionTests } from './holidaysoption.test.ts';
import { runHolidayMoveTests } from './holidaymove.test.ts';
import { runOptionProofTests } from './optionproof.test.ts';
import { runRemindersForTests } from './remindersfor.test.ts';
import { runApplyTests } from './apply.test.ts';
import { runRunGateTests } from './rungate.test.ts';
import { runResetGateTests } from './resetgate.test.ts';
import { runBannerActionTests } from './banneractions.test.ts';
import { runBannerTapTests } from './bannertap.test.ts';
import { runDailySnoozeTests } from './dailysnooze.test.ts';
import { runOpeningTests } from './opening.test.ts';
import { runSavedListStorageTests } from './savedliststorage.test.ts';
import { runReminderLogTests } from './reminderlogs.test.ts';
import { runAppLogTests } from './applog.test.ts';
import { runAppLogFileTests } from './applogfile.test.ts';
import { runUserGuideTests } from './userguide.test.ts';
import { runNotSavedTests } from './notsaved.test.ts';
import { runClockTimeTests } from './clocktimes.test.ts';
import { runSettingsReadTests } from './settingsread.test.ts';
import { runBackupSettingsTests } from './backupsettings.test.ts';
import { runBackupRestoreTests } from './backuprestore.test.ts';
import { runHomeOrderStorageTests, runHomeOrderTests } from './homeorder.test.ts';
import { runListPlaceTests } from './listplace.test.ts';
import { runListMoveTests } from './listmove.test.ts';
import { runAlertShowingTests } from './alertshowing.test.ts';
import { runNewOrEditTests } from './neworedit.test.ts';
import { runOwnPageTests } from './ownpage.test.ts';
import { runPageListTests } from './pagelist.test.ts';
import { runPageParamTests } from './pageparams.test.ts';
import { runTapTests } from './taps.test.ts';
import { runUncheckMissTests } from './uncheckmiss.test.ts';
import { runPresentedTests } from './presented.test.ts';
import { runPurchaseStandingTests } from './purchasestanding.test.ts';
import { runWaitTests } from './wait.test.ts';
import { runTreeTests } from './tree.test.ts';
import { runQuestionTests } from './questions.test.ts';
import { runOneTimeTurnTests } from './onetimeturn.test.ts';
import { runBucketListDeletedTests } from './bucketlistdeleted.test.ts';
import { runMissedLineTests } from './missedlines.test.ts';
import { runRowDateTests } from './rowdate.test.ts';
import { runRowLineTests } from './rowlines.test.ts';
import { runDoneMarkTests, runMissedLineButtonTests } from './donemarks.test.ts';
import { runNewOneWinsTests } from './newonewins.test.ts';
import { runSnoozeOverTests } from './snoozeover.test.ts';
import { runComingUpTests } from './comingup.test.ts';
import { runRowShownTests } from './rowshown.test.ts';
import { runTestSetTests } from './testset.test.ts';
import { runMergeSetTests } from './mergesets.test.ts';
import { runAppClockTests } from './appclock.test.ts';

async function runAll(): Promise<void> {
    console.log('\nReconcile');
    runReconcileTests();

    console.log('\nDaily reset');
    runDailyResetTests();

    console.log('\nDates and times');
    runDatesTests();

    console.log("\nThe themes' colors and the Letters and Page sums");
    runThemeColorsTests();

    console.log('\nQueue view');
    runQueueViewTests();

    console.log('\nBanner actions');
    runBannerActionTests();

    console.log('\nWhat a tapped banner does');
    await runBannerTapTests();

    console.log('\nDaily minute Snooze');
    runDailySnoozeTests();

    console.log('\nRun health');
    runHealthTests();

    console.log('\nMiss candidates');
    runMissCandidateTests();
runWaitTests();

    console.log('\nHow far ahead do we arm?');
    runArmDepthTests();

    console.log('\nOne-list translator');
    runTranslatorCadenceTests();

    console.log('\nSave form');
    runAssembleFormTests();

    console.log('\nOne Time becomes an Appointment');
    runOneTimeTurnTests();

    console.log('\nThe Bucket List, deleted');
    runBucketListDeletedTests();

    console.log('\nThe two new questions (piece 4)');
    runQuestionTests();

    console.log('\nYear of birth');
    runBirthYearTests();

    console.log('\nDated Done');
    runAdvanceDatedTests();

    console.log('\nHolidays as a list');
    runHolidayTests();
    runOptionSheetTests();

    console.log('\nOptions made plug-in');
    runOptionFolderTests();
    runFlexibleOptionTests();
    runWhenMissedOptionTests();
    runMonthlyPairOptionTests();
    runHolidaysOptionTests();
    runHolidayMoveTests();
    runOptionProofTests();

    console.log('\nThe New Year notice');
    runNewYearTests();

    console.log('\nThe typed holiday dates');
    await runTypedDateTests();

    console.log('\nLead moments');
    runLeadMomentsTests();

    console.log('\nReminders for a shaped item');
    runRemindersForTests();

    console.log('\nApply order');
    await runApplyTests();

    console.log('\nDelivered banners');
    runPresentedTests();

    console.log('\nSaved-list transactions');
    await runSavedListStorageTests();

    console.log('\nThe logs');
    await runReminderLogTests();

    console.log("\nThe App's log");
    await runAppLogTests();

    console.log("\nThe file that sends the App's log");
    runAppLogFileTests();

    console.log("\nThe User's Guide");
    runUserGuideTests();

    console.log('\nA save that fails');
    await runNotSavedTests();

    console.log('\nThe Settings times');
    await runClockTimeTests();

    console.log('\nWhat Settings reads');
    await runSettingsReadTests();

    console.log('\nBackup Settings');
    await runBackupSettingsTests();

    console.log('\nRestoring from a backup');
    await runBackupRestoreTests();

    console.log('\nList place');
    runListPlaceTests();
    runListMoveTests();
    runAlertShowingTests();

    console.log('\nNew and Edit, finished before anything else');
    runNewOrEditTests();

    console.log('\nA reminder’s own page');
    runOwnPageTests();
    runPageListTests();
    runPageParamTests();
    runTapTests();

    console.log('\nUn-check after its day');
    runUncheckMissTests();

    console.log('\nHome arrangement');
    runHomeOrderTests();
    await runHomeOrderStorageTests();

    console.log('\nRun gate');
    await runRunGateTests();

    console.log('\nDay-roll gate');
    runResetGateTests();

    console.log('\nOpening sequence');
    await runOpeningTests();

    console.log('\nFree month and purchase');
    runPurchaseStandingTests();

    console.log('\nThe decision tree');
    runTreeTests();

    console.log('\nMissed lines (piece 5a)');
    runMissedLineTests();

    console.log('\nWhich time Done, Skip and the alert work on (piece 5b)');
    runDoneMarkTests();

    console.log('\nThe date a row writes');
    runRowDateTests();
    runRowLineTests();

    console.log('\nThe live missed line and the day a Done is logged (piece 5b)');
    runMissedLineButtonTests();

    console.log('\nThe new one wins (piece 5c)');
    runNewOneWinsTests();

    console.log('\nA snooze judged once');
    runSnoozeOverTests();

    console.log('\nBirthday Snooze and the Coming up line (piece 6)');
    runComingUpTests();

    console.log('\nOne answer per row (part four, piece 5)');
    runRowShownTests();

    console.log('\nThe test set loaded through Replace');
    runTestSetTests();

    console.log('\nThe Merge sets brought in through Merge');
    runMergeSetTests();

    console.log("\nThe app's clock");
    runAppClockTests();

    report();
}

void runAll();
