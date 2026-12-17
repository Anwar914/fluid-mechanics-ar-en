"""Score for the centrifugal pump film: a calm bed (Dmaj9, 92 bpm), a motor hum under the whole run that bends with
the speed changes, a soft air when the valve closes and opens, and a quiet click on every button the operator presses.
Times from pump-shared/film.js (SCRIPT).

    python run_sfx.py <course>/sims/pump-shared/score.py
"""

import os

from sfx.score_kit import airy, bed, chords, hz, motor
from sfx.synth import click

TIMELINE = "../pump-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "pump-score.wav")
TARGET_LUFS = -14.0
SEED = 23

CHORDS = chords("Dmaj9:D2 A2 C#3 E3 F#3/D1", "Bm9:B1 F#2 A2 C#3 D3/B0", "Gmaj7:G2 D3 F#3 B3/G1", "A6sus:A2 D3 E3 F#3 B3/A1")
MOTIF = [(0.5, hz("F#5")), (1.5, hz("A5")), (2.5, hz("E5"))]
CLICKS = (1.6, 4.6, 4.9, 5.3, 6.9, 9.6, 12.8, 14.4, 16.6, 18.6, 18.9, 19.2, 19.7, 22.4, 22.8, 23.1, 23.4, 23.8, 24.4)


def score(mix, tl):
    dur = tl["duration"]
    left, right, low, drums = bed(dur, 92, CHORDS, MOTIF, motif_voice="epiano", kicks=(0, 2.5), snares=(), hats=8, swing=0.0, keys_vel=0.65, keys_lp=3400)
    mix.put_stereo(0, left, right, 0.11)
    mix.put(0, low, 0.11)
    mix.put(0, drums, 0.04)
    # the motor: one long hum, a step up for the speed rise and down for the drop
    mix.put(0.0, motor(14.4, 150, 900, 10), 0.012)
    mix.put(14.4, motor(2.2, 170, 1050, 10), 0.014)
    mix.put(16.6, motor(dur - 16.6, 130, 800, 10), 0.011)
    mix.put(9.6, airy(1.4, 700, 1800, 0.6), 0.025)
    mix.put(12.8, airy(1.4, 500, 1500, 0.6), 0.025)
    for t in CLICKS:
        mix.put(t, click(2400, 0.025), 0.055)
