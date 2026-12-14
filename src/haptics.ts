// Physical feedback for celebrations.
// Android (Chrome, Firefox…): the Vibration API gives a real buzz.
// iPhone/iPad: websites can't vibrate, but since iOS 18 toggling a native
// <input type="checkbox" switch> plays the system haptic tick, so we tap it a few times.

let iosSwitch: HTMLLabelElement | null = null;
function iosTick() {
  if (!iosSwitch) {
    iosSwitch = document.createElement('label');
    iosSwitch.setAttribute('aria-hidden', 'true');
    Object.assign(iosSwitch.style, { position: 'fixed', left: '-9999px', opacity: '0', pointerEvents: 'none' });
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    iosSwitch.appendChild(input);
    document.body.appendChild(iosSwitch);
  }
  iosSwitch.click();
}

/** A celebratory buzz: short-pause-long on Android, a triple tap on iOS 18+. Must run from a tap. */
export function celebrateHaptic() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator && navigator.vibrate([40, 60, 120])) return;
  try {
    iosTick();
    setTimeout(iosTick, 90);
    setTimeout(iosTick, 180);
  } catch { /* no haptics available */ }
}
