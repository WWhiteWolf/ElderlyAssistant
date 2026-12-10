// Flexible: its page on the Options sheet (Options made plug-in, Step 2).

import { OneButton } from '../../../components/OptionPageParts';
import type { OptionPageProps } from '../option-shape';
import type { FlexibleValue } from './meaning';

export default function FlexiblePage({ value, onChange }: OptionPageProps<FlexibleValue>) {
    return <OneButton label="Flexible" on={value} onPress={() => onChange(!value)} />;
}
