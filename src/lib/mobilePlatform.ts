// Capacitor + Web platform bridge for Android haptics, immersive fullscreen, and hardware back button.
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

export type HapticPattern =
  | 'tap'
  | 'hit'
  | 'heavyHit'
  | 'block'
  | 'finisherStart'
  | 'finisherBeat'
  | 'ko';

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

function webVibrate(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* ignore unsupported vibration */
    }
  }
}

export async function triggerHaptic(pattern: HapticPattern, enabled: boolean): Promise<void> {
  if (!enabled) return;

  if (!isNativePlatform()) {
    switch (pattern) {
      case 'tap':
        webVibrate(12);
        return;
      case 'block':
        webVibrate([18, 25, 18]);
        return;
      case 'hit':
        webVibrate(35);
        return;
      case 'heavyHit':
        webVibrate([55, 30, 45]);
        return;
      case 'finisherStart':
        webVibrate([40, 40, 80]);
        return;
      case 'finisherBeat':
        webVibrate([60, 35, 70]);
        return;
      case 'ko':
        webVibrate([80, 40, 120, 40, 180]);
        return;
    }
  }

  try {
    switch (pattern) {
      case 'tap':
        await Haptics.impact({ style: ImpactStyle.Light });
        break;
      case 'block':
        await Haptics.impact({ style: ImpactStyle.Medium });
        break;
      case 'hit':
        await Haptics.impact({ style: ImpactStyle.Medium });
        break;
      case 'heavyHit':
        await Haptics.impact({ style: ImpactStyle.Heavy });
        break;
      case 'finisherStart':
        await Haptics.notification({ type: NotificationType.Warning });
        break;
      case 'finisherBeat':
        await Haptics.vibrate({ duration: 95 });
        break;
      case 'ko':
        await Haptics.notification({ type: NotificationType.Success });
        await Haptics.vibrate({ duration: 180 });
        break;
    }
  } catch {
    /* native haptics unavailable */
  }
}

export async function applyImmersiveFullscreen(enabled: boolean): Promise<void> {
  if (isNativePlatform()) {
    try {
      await StatusBar.setOverlaysWebView({ overlay: enabled });
      await StatusBar.setStyle({ style: Style.Dark });
      if (enabled) {
        await StatusBar.hide();
      } else {
        await StatusBar.show();
      }
    } catch {
      /* ignore status bar errors */
    }
    return;
  }

  if (typeof document === 'undefined') return;
  try {
    if (enabled) {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {
    /* browser fullscreen may require direct user gesture or be unsupported */
  }
}

export function registerAndroidBackButton(onBack: () => boolean): () => void {
  if (!isNativeAndroid()) return () => {};

  let disposed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  CapApp.addListener('backButton', () => {
    const handled = onBack();
    if (!handled) {
      CapApp.minimizeApp().catch(() => {});
    }
  })
    .then((listener) => {
      if (disposed) {
        listener.remove().catch(() => {});
      } else {
        handle = listener;
      }
    })
    .catch(() => {});

  return () => {
    disposed = true;
    handle?.remove().catch(() => {});
  };
}
