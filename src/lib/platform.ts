import { Capacitor } from '@capacitor/core';

/** True when running inside the Android app (Capacitor), false in a browser. */
export const isNative = Capacitor.isNativePlatform();
