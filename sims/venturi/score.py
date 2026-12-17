"""Score for the Venturi meter film: the same calm bed as the pump film, water rushing as the flow rises (7.4 s),
quiet clicks on the operator's presses, and a low rumble when the throat cavitates (22.4 s).

    python run_sfx.py <course>/sims/venturi/score.py
"""

import os

from sfx.score_kit import airy, bed, chords, hz, motor, thud
from sfx.synth import click

TIMELINE = "../venturi-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "venturi-score.wav")
TARGET_LUFS = -14.0
SEED = 29

CHORDS = chords("Dmaj9:D2 A2 C#3 E3 F#3/D1", "Bm9:B1 F#2 A2 C#3 D3/B0", "Gmaj7:G2 D3 F#3 B3/G1", "A6sus:A2 D3 E3 F#3 B3/A1")
MOTIF = [(0.5, hz("F#5")), (1.5, hz("A5")), (2.5, hz("E5"))]


def score(mix, tl):
    dur = tl["duration"]
    left, right, low, drums = bed(dur, 92, CHORDS, MOTIF, motif_voice="epiano", kicks=(0, 2.5), snares=(), hats=8, swing=0.0, keys_vel=0.65, keys_lp=3400)
    mix.put_stereo(0, left, right, 0.11)
    mix.put(0, low, 0.11)
    mix.put(0, drums, 0.04)
    mix.put(7.4, airy(3.0, 400, 2200, 0.8), 0.03)
    for t in (7.4, 11.2, 16.4, 22.4):
        mix.put(t, click(2400, 0.025), 0.055)
    mix.put(22.5, motor(3.6, 60, 600, 18), 0.03)
    mix.put(22.5, thud(70, 0.05, 0.5), 0.08)
