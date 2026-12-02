import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** The system's "reduce motion": an animation is a motion the shopper may have asked not to see. Follows the setting while mounted. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled?.().then((value) => live && setReduced(Boolean(value)));
    const subscription = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (value: boolean) => setReduced(Boolean(value)));
    return () => {
      live = false;
      subscription?.remove?.();
    };
  }, []);
  return reduced;
}
