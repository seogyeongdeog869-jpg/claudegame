"""Sound registry: generator modules decorate functions to register the files they produce."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Callable

REG: list["Spec"] = []


@dataclass
class Spec:
    name: str
    fn: Callable
    desc: str
    kind: str = "sfx"          # "sfx" -> WAV, "music" -> OGG
    loop: bool = False
    instant: bool = False      # attack transient must be instant (sub-ms fade-in, starts at zero)
    args: tuple = ()
    peak_db: float | None = None
    trim: bool = True          # trim decayed silence (< -66 dB re. peak) at the end

    @property
    def stereo(self) -> bool:
        return self.kind == "music" or self.name.startswith(("ui_", "mus_", "amb_"))


def sound(name: str, desc: str, loop: bool = False, instant: bool = False, trim: bool = True):
    def deco(fn):
        REG.append(Spec(name, fn, desc, "sfx", loop, instant, (), None, trim))
        return fn
    return deco


def variants(base: str, count: int, desc: str, instant: bool = False):
    """Register base_1..base_count; the generator receives the variation index (1-based)."""
    def deco(fn):
        for i in range(1, count + 1):
            REG.append(Spec(f"{base}_{i}", fn, f"{desc} (var {i}/{count})", "sfx", False, instant, (i,)))
        return fn
    return deco


def track(name: str, desc: str, loop: bool = False):
    def deco(fn):
        REG.append(Spec(name, fn, desc, "music", loop, False, (), None, False))
        return fn
    return deco
