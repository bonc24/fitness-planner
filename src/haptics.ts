// Physical feedback for celebrations.
// Android (Chrome, Firefox…): the Vibration API gives a real buzz.
// iPhone: websites can't vibrate, but toggling a native <input type="checkbox" switch> plays the
// system haptic tick. iOS 17.4–26.4 allowed doing that from code (iosTick below); since 26.5 only a
// real finger tap on the switch ticks, which HapticOverlay (ui.tsx) provides on our buttons.
// iPad: no vibration motor, so nothing can be felt.

export type HapticSupport = 'vibrate' | 'ios-tap' | 'ipad' | 'none';

const isIPad = () =>
  /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isIOS = () => /iPhone|iPod/.test(navigator.userAgent) || isIPad();
const iosVersion = () => Number(navigator.userAgent.match(/OS (\d+)_/)?.[1] ?? navigator.userAgent.match(/Version\/(\d+)/)?.[1] ?? 0);

export function hapticSupport(): HapticSupport {
  if (typeof navigator === 'undefined') return 'none';
  if (isIPad()) return 'ipad';
  if ('vibrate' in navigator && !isIOS()) return 'vibrate';
  if (isIOS()) return 'ios-tap';
  return 'none';
}
export const iosTooOld = () => isIOS() && iosVersion() > 0 && iosVersion() < 18;

/** One iOS system haptic tick. Must run inside a tap handler to be felt. */
function iosTick() {
  const label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  document.head.removeChild(label);
}

/** A celebratory buzz: short-pause-long on Android, haptic taps on iPhone (iOS 18+). Call from a tap. */
export function celebrateHaptic() {
  try {
    const s = hapticSupport();
    if (s === 'vibrate') { navigator.vibrate([60, 50, 160]); return; }
    if (s === 'ios-tap') {
      iosTick(); // the first tick is inside the tap, so iOS allows it
      setTimeout(iosTick, 120);
      setTimeout(iosTick, 240);
    }
  } catch { /* no haptics available */ }
}
