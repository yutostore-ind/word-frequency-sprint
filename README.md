# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/yutostore-ind/word-frequency-sprint/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/yutostore-ind/word-frequency-sprint/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

An entry for [make.fun's bounty](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636): find the ten most frequent words of a text, fastest correct Node.js program wins.

## How it works

- Reads the only file in `/input` once, as a single `Buffer`, and scans it byte by byte. Words are runs of `a`–`z`; spaces, tabs, CRs and LFs separate them.
- Counts words in a custom open-addressing hash table over typed arrays (`Int32Array`/`Uint32Array`), so a repeated word costs no string allocation and no `Map` entry. The table is sized from the file size and doubles if distinct words outgrow it.
- Identity is never decided by the hash alone. Each slot stores the word's length and its first eight bytes packed into two `uint32`s — exact for words up to eight letters — and longer words are compared byte for byte past byte eight against their representative occurrence. Crafted hash collisions can only slow a probe, never merge two different words.
- Counts are `Int32`, so counts past 65,535 are exact, and there is no plain object to miscount the word `constructor`.
- Selection is partial: only the current top ten is kept, ordered by count descending, then lexicographic (byte) ascending; most distinct words are rejected by one count comparison against tenth place.
- Writes `word count` lines to `/output/<id>.out`.

## Entry

- Repository: `yutostore-ind/word-frequency-sprint`
- Entrypoint: `main.ts` (Node 22, standard library only)

## License

MIT. See [LICENSE](LICENSE).
