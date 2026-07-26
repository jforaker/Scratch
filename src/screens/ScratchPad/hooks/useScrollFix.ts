import { useCallback, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/**
 * Works around a react-native-macos Fabric bug where NSScrollView's
 * documentView height drifts on window resize (it has a flexible
 * autoresizing mask), which can leave the ScrollView unscrollable after
 * e.g. a fullscreen round-trip. Toggling the content height by 1pt after
 * every resize forces a content-size state update, which re-syncs the
 * documentView frame.
 *
 * Dimensions/useWindowDimensions never fire on window resize in
 * react-native-macos, so the resize signal is the ScrollView's own
 * onLayout (it must be sized relative to the window, e.g. flex: 1).
 *
 * Usage: <ScrollView onLayout={onLayout} contentContainerStyle={[..., style]} />
 */
export function useScrollFix() {
  const [nudge, setNudge] = useState(0);
  const lastSize = useRef<{ width: number; height: number } | null>(null);

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    const last = lastSize.current;
    if (last && (last.width !== width || last.height !== height)) {
      setNudge((n) => (n ? 0 : 1));
    }
    lastSize.current = { width, height };
  }, []);

  return { onLayout, style: { paddingBottom: nudge } };
}
