import os
import wave
import numpy as np

os.makedirs("assets/audio", exist_ok=True)
SR = 24000


def save_wav(path, samples):
    samples = np.clip(samples, -1.0, 1.0)
    pcm = (samples * 32767).astype(np.int16)
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def make_click():
    t = np.linspace(0, 0.045, int(SR * 0.045), False)
    env = np.exp(-t * 95)
    sig = (np.sin(2 * np.pi * 1650 * t) * 0.5 + np.sin(2 * np.pi * 3200 * t) * 0.3) * env
    save_wav("assets/audio/click.wav", sig * 0.65)


def make_snap():
    # Crisp hardware cable/RAM snap click
    t = np.linspace(0, 0.08, int(SR * 0.08), False)
    noise = np.random.default_rng(7).normal(0, 1, len(t))
    env1 = np.exp(-t * 80)
    env2 = np.exp(-np.maximum(0, t - 0.018) * 110) * (t >= 0.018)
    sig = (noise * 0.45 + np.sin(2 * np.pi * 920 * t) * 0.4) * env1 + np.sin(2 * np.pi * 2400 * t) * 0.5 * env2
    save_wav("assets/audio/snap.wav", sig * 0.75)


def make_notify():
    # Corporate ticketing chime (two-tone pleasant bell)
    t = np.linspace(0, 0.36, int(SR * 0.36), False)
    n1 = np.sin(2 * np.pi * 659.25 * t) * np.exp(-t * 9)
    t2 = np.maximum(0, t - 0.11)
    n2 = np.sin(2 * np.pi * 880.0 * t2) * np.exp(-t2 * 8) * (t >= 0.11)
    save_wav("assets/audio/notify.wav", (n1 * 0.5 + n2 * 0.6) * 0.7)


def make_success():
    # Ascending triad chime
    t = np.linspace(0, 0.52, int(SR * 0.52), False)
    sig = np.zeros_like(t)
    for idx, freq in enumerate([523.25, 659.25, 783.99, 1046.5]):
        start = idx * 0.085
        dt = np.maximum(0, t - start)
        sig += np.sin(2 * np.pi * freq * dt) * np.exp(-dt * 7.5) * (t >= start) * 0.35
    save_wav("assets/audio/success.wav", sig * 0.75)


def make_error():
    # Low double buzz
    t = np.linspace(0, 0.28, int(SR * 0.28), False)
    gate = ((t < 0.11) | ((t >= 0.14) & (t < 0.26))).astype(float)
    sig = (np.sin(2 * np.pi * 175 * t) * 0.6 + np.sin(2 * np.pi * 235 * t) * 0.35) * gate * np.exp(-t * 3.5)
    save_wav("assets/audio/error.wav", sig * 0.65)


def make_printer_beep():
    t = np.linspace(0, 0.22, int(SR * 0.22), False)
    env = np.where(t < 0.18, 1.0, np.exp(-(t - 0.18) * 60))
    sig = np.sin(2 * np.pi * 2150 * t) * env * 0.45
    save_wav("assets/audio/printer_beep.wav", sig)


def make_footstep():
    # Soft office carpet step
    t = np.linspace(0, 0.09, int(SR * 0.09), False)
    noise = np.random.default_rng(42).normal(0, 1, len(t))
    # Simple low-pass via cumulative moving average
    kernel = np.ones(18) / 18.0
    low = np.convolve(noise, kernel, mode="same")
    env = np.exp(-t * 38) * (1 - np.exp(-t * 250))
    sig = (low * 0.9 + np.sin(2 * np.pi * 95 * t) * 0.35) * env
    save_wav("assets/audio/footstep.wav", sig * 0.65)


if __name__ == "__main__":
    make_click()
    make_snap()
    make_notify()
    make_success()
    make_error()
    make_printer_beep()
    make_footstep()
    print("All SFX generated.")
