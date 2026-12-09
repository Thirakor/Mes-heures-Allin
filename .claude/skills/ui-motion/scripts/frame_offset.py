"""Find timing lag between a full render and the reference, one source frame at a time.

    python3 frame_offset.py renders/copy.mp4 ref.mp4 25.0-26.0 27.3-28.8 ...

For each source frame n of the reference inside each window, takes our render at the middle of that frame
and finds which reference frame (n-4 .. n+4) it matches best (grey 96x54, mean squared error). Prints the
list of (matched - expected): a run of -1 means our act is one source frame late in the full render.
Snapshots can hide this (they seek one composition); measure on the rendered MP4.
"""
import subprocess
import sys

import numpy as np


def fps_of(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                        "stream=r_frame_rate", "-of", "csv=p=0", path], capture_output=True, text=True).stdout.strip()
    a, b = r.split("/")
    return float(a) / float(b)


def load(path, fps):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps={fps},scale=96:54,format=gray",
                          "-f", "rawvideo", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, 54, 96).astype(np.float32)


def main():
    ours_p, ref_p, *wins = sys.argv[1:]
    of, rf = fps_of(ours_p), fps_of(ref_p)
    ours, ref = load(ours_p, of), load(ref_p, rf)
    for w in wins:
        a, b = (float(x) for x in w.split("-"))
        lags = []
        for n in range(int(a * rf), int(b * rf)):
            k = int((n + 0.5) / rf * of)
            if k >= len(ours) or n + 5 > len(ref) or n < 4:
                continue
            err = [((ref[j] - ours[k]) ** 2).mean() for j in range(n - 4, n + 5)]
            lags.append(int(np.argmin(err)) - 4)
        med = float(np.median(lags)) if lags else 0.0
        verdict = "late" if med <= -1 else ("early" if med >= 1 else "in sync")
        print(f"{w}: median {med:+.0f} source frame(s), {verdict}  {lags}")


if __name__ == "__main__":
    main()
