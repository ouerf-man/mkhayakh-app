# Motion

The UI moves quickly and quietly; the mascot is bouncy. Built with Reanimated.

## Durations
| Token | ms | Use |
|---|---|---|
| `fast` | 120 | Button press, toggle |
| `base` | 250 | Screen elements entering, sheets |
| `slow` | 500 | Mood change crossfade, HP number counting up |

## Easing
- UI: `Easing.out(Easing.cubic)` for entering, `Easing.in(Easing.cubic)` for leaving.
- Mascot: springs — `{ damping: 12, stiffness: 180 }` for bounces, `{ damping: 20 }` for settling.

## Mascot loops and reactions
| Motion | Spec |
|---|---|
| Breathing | scale 1 → 1.03 → 1, 3.2 s loop, ease in-out |
| Blink | eyes close for 120 ms every 3–6 s (random) |
| Tap | squash 0.92, then spring back + a random darija line in the speech bubble |
| Praise | jump 12 px with a spring, sparkles pop |
| Mood change | small shake (±4°, 300 ms), then the color and face crossfade (500 ms) |
| Rot details | flies orbit (4 s loop); the yogurt melt drips (2.5 s loop) |
| HP number | counts up or down to the new value over 500 ms |

## Reduced motion
When iOS "Reduce Motion" is on: no breathing, bouncing or orbiting. Moods switch with a plain 250 ms crossfade; the HP number jumps straight to its value.

## Performance
60 fps on an iPhone XR / 11 class device. Run animations on the UI thread (Reanimated worklets); never animate the SVG path data itself, only transforms and opacity.
