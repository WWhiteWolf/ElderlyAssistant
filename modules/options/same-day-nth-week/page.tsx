// Same Day Nth Week: its page on the Options sheet (Options made plug-in,
// Step 3). The week, then the weekday.

import { ChipRow } from '../../../components/OptionPageParts';
import { DAY_NAMES } from '../../../constants/day-names';
import type { OptionPageProps } from '../option-shape';
import { WEEK_CHOICES, type SameDayNthWeekValue } from './meaning';

export default function SameDayNthWeekPage({ value, onChange }: OptionPageProps<SameDayNthWeekValue>) {
    return (
        <>
            <ChipRow
                options={WEEK_CHOICES.map((one) => ({ id: String(one.value), label: one.label }))}
                value={value.weekdayOrdinal != null ? String(value.weekdayOrdinal) : undefined}
                onChange={(id) => onChange({ ...value, weekdayOrdinal: id != null ? Number(id) : undefined })}
            />
            <ChipRow
                options={DAY_NAMES.map((d, i) => ({ id: String(i), label: d }))}
                value={value.ordinalWeekday != null ? String(value.ordinalWeekday) : undefined}
                onChange={(id) => onChange({ ...value, ordinalWeekday: id != null ? Number(id) : undefined })}
            />
        </>
    );
}
