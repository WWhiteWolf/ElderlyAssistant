import { createContext, useContext, useId, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

type Register = (id: string, node: ReactNode | null) => void;

const CoverDispatch = createContext<Register>(() => {});

export function CoverRoot({ children }: { children: ReactNode }) {
    const [slots, setSlots] = useState<{ id: string; node: ReactNode }[]>([]);
    const register = useMemo<Register>(
        () => (id, node) => {
            setSlots((prev) => {
                const at = prev.findIndex((one) => one.id === id);
                if (node == null) {
                    return at < 0 ? prev : prev.filter((one) => one.id !== id);
                }
                // A pop-up keeps its place from when it opens to when it
                // closes; a redraw only renews its contents. A newly opened
                // one goes on top of those already showing.
                if (at < 0) return [...prev, { id, node }];
                const next = [...prev];
                next[at] = { id, node };
                return next;
            });
        },
        [],
    );
    return (
        <CoverDispatch.Provider value={register}>
            <View style={styles.root}>
                {children}
                {slots.map((one) => (
                    <View key={one.id} style={styles.slot} pointerEvents="box-none">
                        {one.node}
                    </View>
                ))}
            </View>
        </CoverDispatch.Provider>
    );
}

/** Draws in the app window, so it turns with the page. Native Modal does not. */
export function Cover({ visible, children }: { visible: boolean; children: ReactNode }) {
    const register = useContext(CoverDispatch);
    const id = useId();
    useLayoutEffect(() => {
        register(id, visible ? children : null);
        return () => register(id, null);
    }, [visible, children, id, register]);
    return null;
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    slot: {
        ...StyleSheet.absoluteFill,
        zIndex: 100,
        elevation: 100,
    },
});
