import { useLocalSearchParams } from 'expo-router';
import ReminderLogPage from '../components/ReminderLogPage';
import { kindParamOf } from '../modules/page-params';

export default function LogScreen() {
    const { kind } = useLocalSearchParams<{ kind?: string | string[] }>();
    return <ReminderLogPage kind={kindParamOf(kind)} />;
}
