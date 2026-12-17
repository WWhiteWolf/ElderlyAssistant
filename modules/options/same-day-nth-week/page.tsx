// Same Day Nth Week: its page on the Options sheet (Options made plug-in,
// Step 3). The week, then the weekday.

import { ChipRow, WeekdayChipRow } from '../../../components/OptionPageParts';
import type { OptionPageProps } from '../option-shape';
import { WEEK_CHOICES, type SameDayNthWeekValue } from './meaning';

export default function SameDayNthWeekPage({ value, onChange }: OptionPageProps<SameDayNthWeekValue>) {
    return (
        <>
            <ChipRow
                options={WEEK_CHOICES}
                value={value.weekdayOrdinal}
                onChange={(weekdayOrdinal) => onChange({ ...value, weekdayOrdinal })}
            />
            <WeekdayChipRow
                value={value.ordinalWeekday}
                onChange={(ordinalWeekday) => onChange({ ...value, ordinalWeekday })}
            />
        </>
    );
}
