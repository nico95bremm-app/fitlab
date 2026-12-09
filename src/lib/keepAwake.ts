import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';
import { Platform } from 'react-native';

const TAG = 'fitlab-training';

/**
 * Hält den Bildschirm an, solange `on` wahr ist.
 * Im Browser (Wake Lock API, iPhone ab iOS 16.4) wird die Sperre beim Zurückkehren in die App neu angefordert,
 * weil der Browser sie beim Wechsel in den Hintergrund automatisch aufhebt.
 */
export function useKeepScreenOn(on: boolean) {
  useEffect(() => {
    if (!on) return;
    if (Platform.OS !== 'web') {
      activateKeepAwakeAsync(TAG).catch(() => {});
      return () => {
        try {
          deactivateKeepAwake(TAG);
        } catch {
          // schon freigegeben
        }
      };
    }
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }) : null;
    if (!nav?.wakeLock) return;
    let lock: { release: () => Promise<void> } | null = null;
    let stopped = false;
    const request = async () => {
      if (stopped || document.visibilityState !== 'visible') return;
      try {
        lock = await nav.wakeLock!.request('screen');
      } catch {
        // z. B. Energiesparmodus – dann eben nicht
      }
    };
    const onVis = () => document.visibilityState === 'visible' && request();
    request();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', onVis);
      lock?.release().catch(() => {});
    };
  }, [on]);
}

/** Ob das Gerät den Bildschirm wachhalten kann (für den Hinweis in den Einstellungen). */
export function canKeepScreenOn() {
  if (Platform.OS !== 'web') return true;
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}
