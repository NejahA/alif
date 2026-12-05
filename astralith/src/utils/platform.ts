import { Capacitor } from '@capacitor/core';

export type PlatformType = 'desktop' | 'android' | 'web';

export function getPlatformType(): PlatformType {
  // 1. Capacitor native Android check
  try {
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
      return 'android';
    }
  } catch {}

  // 2. User Agent Android check
  if (typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)) {
    return 'android';
  }

  // 3. Electron / Desktop check
  if (
    typeof window !== 'undefined' &&
    ((window as any).astralithDesktop ||
      (window as any).process?.type === 'renderer' ||
      /electron/i.test(navigator.userAgent))
  ) {
    return 'desktop';
  }

  // 4. Default based on touch / screen pointer
  if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 768) {
    return 'android';
  }

  return 'desktop';
}

export const isAndroid = (): boolean => getPlatformType() === 'android';
export const isDesktop = (): boolean => getPlatformType() === 'desktop';

/**
 * Returns an isolated storage key scoped strictly to the current device platform.
 * This guarantees desktop and android data/preferences never collide or overwrite each other.
 */
export const getDeviceStorageKey = (key: string): string => {
  const platform = getPlatformType();
  return `astralith_${platform}_${key}`;
};
