# Audio Assets & Custom MP3 Drop-In Guide (`public/audio/`)

This directory stores real Japanese anime voice clips and optional custom soundtrack overrides for **Наруто и Саске: Путь к Сердцу 🌸**.

## Included & Verified Audio Clips

| File | Key | Size | Format | Description |
| :--- | :--- | ---: | :--- | :--- |
| `dattebayo_1.mp3` | `naruto:dattebayo` | 21,661 B | MP3 (ID3v2) | Naruto (JP) frustrated/energetic *«Dattebayo!!»* shout when tripping in mud |
| `dattebayo_2.mp3` | `naruto:dattebayo` | 5,886 B | MP3 (ID3v2) | Naruto (JP) playful *«Dattebayo!»* alternate clip |
| `usuratonkachi_1.mp3` | `sasuke:usuratonkachi` | 18,396 B | MP3 (ID3v2) | Sasuke (JP) tired, exasperated *«Usuratonkachi...»* sigh |

All shipped files are validated binary MP3 streams (`> 2 KB` with valid `ID3` / MPEG sync headers).

## Drop-In Custom MP3 / OGG / WAV Replacements

You can replace any voice clip or add a custom Part 1 Naruto OST MP3 (such as Toshio Masuda's *Konohamaru's Theme* or *Afternoon of Konoha*) at any time:

1. Copy your audio file (`.mp3`, `.ogg`, or `.wav`, at least `2 KB`) into `public/audio/` using the exact filename below:
   - **`bgm_konoha.mp3`** — Custom looping background music during the forest run (e.g. *Konohamaru's Theme* / *Afternoon of Konoha*).
   - **`dattebayo_1.mp3`** / **`dattebayo_2.mp3`** — Naruto's *«Dattebayo!»* voice clips.
   - **`usuratonkachi_1.mp3`** / **`usuratonkachi_2.mp3`** — Sasuke's *«Usuratonkachi...»* voice clips.
   - **`hmph_dry_1.mp3`** — Sasuke's short dry *«Hn...»* reaction for the distant mud ending.
2. If enabling an optional slot (`bgm_konoha.mp3`, `usuratonkachi_2.mp3`, or `hmph_dry_1.mp3`), set `"present": true` for that entry in [`manifest.json`](./manifest.json).

## 100% Offline Procedural Fallback

Whenever a slot has `"present": false` or cannot be decoded:
- **`KonohaOstSynth`** (`src/audio/KonohaOstSynth.js`) synthesizes an original Part 1 Konoha soundtrack in real time using shakuhachi/bamboo flute, plucked tsugaru shamisen, serene koto, temple woodblocks, marimba, walking bass, and taiko drums—morphing dynamically across **`thicket`** -> **`glade`** -> **`lake`** and performing 5 distinct ending themes (`kiss_clean`, `mud_knight`, `hold_hands`, `dry_distant`, `empty_handed`).
- **`VoiceAndSfx`** (`src/audio/VoiceAndSfx.js`) synthesizes multi-syllable Japanese vocal formants (*da-tte-ba-yo!*, *u-su-ra-ton-ka-chi...*, *hn...*) and all 12 gameplay/cutscene SFX completely offline.
