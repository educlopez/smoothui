# SmoothUI playback variations

The original Foley and Classic WAVs are the center takes. The files under
`apps/docs/public/sounds/variations/` were derived locally from those WAVs,
using FFmpeg at 96% and 104% of the original sample rate and resampling to
44.1 kHz PCM. They are edits of the original cues, not independent
ElevenLabs generations.

The original material takes from Switches still live under
`apps/docs/public/sounds/switches/` to preserve their URLs. Their independent
press and release takes now surface under Foley and Classic. Their source is
recorded in [Switches provenance](switch-sounds.md).

Studio, Glass, and Arcade are synthesized. They use the same three rate
choices for preview and offline export. Playback excludes the immediately
previous take of the same cue whenever another take is available.
