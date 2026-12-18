import { View } from 'react-native';
import { useTheme } from '../constants/Themes';

// The header "bridge" — the strip between a page's header and its content,
// drawn by PageFrame unless the page declines it, as the calendar does.
// Four bands (Patrick's design, iterated in the Simulator): page-color
// (3px), bridge-color (4px), page-color (3px), bridge-color (4px) — the
// light bands read wider than they are, so the colored bands are a touch
// taller. Colors ride the existing theme keys; no new ones. One shared
// component, so a bridge change is one edit here.
export default function Bridge() {
    const theme = useTheme();
    return (
        <>
            <View style={{ height: 3, backgroundColor: theme.pageBackground }} />
            <View style={{ height: 4, backgroundColor: theme.bridge }} />
            <View style={{ height: 3, backgroundColor: theme.pageBackground }} />
            <View style={{ height: 4, backgroundColor: theme.bridge }} />
        </>
    );
}
