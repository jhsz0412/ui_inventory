const SOUND_STORAGE_KEY = "inventory.notifications.sound";

export function readNotificationSoundPreference(): boolean {
  try {
    return localStorage.getItem(SOUND_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveNotificationSoundPreference(enabled: boolean) {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
  } catch {
    // Storage may be unavailable; the in-memory preference still works.
  }
}

/**
 * Optional short chime for Critical notifications, using the Web Audio API so
 * no audio asset needs to be bundled. Browsers may block audio until the user
 * has interacted with the page, so failures are deliberately ignored.
 */
export function playNotificationSound() {
  try {
    const AudioContextCtor =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioContextCtor) return;

    const context = new AudioContextCtor();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      context.currentTime + 0.25,
    );

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start();
    oscillator.stop(context.currentTime + 0.26);
    oscillator.onended = () => {
      void context.close().catch(() => undefined);
    };
  } catch {
    // Sound is optional; never let it affect notification delivery.
  }
}
