# Shipped media

All playable media lives in **public/media/**. The production build includes the actual files. ZIP archives, editor projects, unused sprites and preview renders stay outside the app.

| Shipped files | Creator and original source | License and edits |
| --- | --- | --- |
| idle.png, walk.png, hurt.png, attack.png, death.png, specimen.png | SpriteCanvas, [Free Slime Sprite Sheet](https://spritecanvas.com/free-sprite-sheets/slime/) and [character package](https://spritecanvas.com/free/slime-character-pack.zip) | CC0 1.0, confirmed in slime/LICENSE.txt. Used the five east-facing animation atlases and their export.json rectangles from slime/animations. Selected six frames per action on the original shared baseline, reduced them to pixel scale, remapped the palette, and drew larger glinting eyes, angled brows, two fangs, small horns and expression details. The still comes from idle. |
| cover.png | Builder Day artwork supplied by the project owner | Original PNG used unchanged on the opening screen. |
| marquee.png | Original procedural cabinet scenery with the adapted SpriteCanvas slime | Pixel skyline, moon, windows, server island and sparks drawn for the game. The creature embedded in the marquee uses the same CC0 source. |
| warning.svg, star.svg | Kenney, [UI Pack — Adventure](https://kenney.nl/assets/ui-pack-adventure), [creator's source download](https://opengameart.org/content/ui-pack-adventure) | CC0, verified in the archive's License.txt. Vector/minimap_icon_exclamation_red.svg and Vector/minimap_icon_star_yellow.svg, renamed and scaled in the UI. |
| puff.png | Kenney Vleugels, [Smoke Particle Assets](https://opengameart.org/content/smoke-particle-assets) | CC0, verified in license.txt. Resized PNG/White puff/whitePuff00.png to a small capture cloud. |
| confirm.wav, error.wav | Kenney, [Interface Sounds](https://opengameart.org/content/interface-sounds) | CC0, verified in License.txt. Audio/confirmation_001.ogg and Audio/error_004.ogg converted to mono 32 kHz PCM WAV. Cues capped at 0.7 s. |
| scan.wav, lock.wav | Kenney, [Sci-fi Sounds](https://opengameart.org/content/sci-fi-sounds) | CC0, verified in License.txt. Audio/laserSmall_002.ogg and Audio/doorClose_000.ogg converted to mono 32 kHz PCM WAV and capped at 0.7 s. |
| curious.mp3 | emanresU, [8-Bit Curious Theme](https://opengameart.org/content/8-bit-curious-theme) | CC0 as marked on the creator's download page. Transcoded the full curious_theme.wav to MP3 for local looping. |
| victory.mp3 | Wolfgang_, [8-Bit Victory Loop](https://opengameart.org/content/8-bit-victory-loop) | CC0 as marked on the creator's download page. Used the posted audio file 8bitvictory_0.ogg. Encoded its first 4.2 seconds as MP3 with a 0.7-second fade. The separate ZIP contains the NSF and FamiTracker project. |
| jersey.ttf | The Soft Type Project Authors, [Jersey 10](https://github.com/google/fonts/tree/main/ofl/jersey10) | SIL Open Font License 1.1, unmodified Google Fonts download. [Included license](public/licenses/jersey10-OFL.txt). |
| plex.ttf | IBM Corp., [IBM Plex Mono](https://github.com/google/fonts/tree/main/ofl/ibmplexmono) | SIL Open Font License 1.1, unmodified Google Fonts download. [Included license](public/licenses/ibmplexmono-OFL.txt). |

SpriteCanvas discloses that it generated the source artwork and motion with AI and aligned the results for game use. The published general rules require an original hackathon project and describe permitted building blocks. They contain no explicit AI-art condition. A specific event may publish additional terms. [SpriteCanvas disclosure](https://spritecanvas.itch.io/free-cc0-monster-sprites) · [Supabase hackathon rules](https://hackathon.supabase.com/hackathon-rules).

The descending squeal and three-note chuckle are original Web Audio voices. Local **squeal.wav** and **chuckle.wav** mix the same note contours with the Kenney scan and error cues into single reaction clips for browsers that offer media playback without Web Audio. The scan strip, afterimages, pixel confetti, trails, shutters and hatch are drawn by the game. Audio starts with a player gesture.

[Creative Commons CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

