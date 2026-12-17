# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Mitselwixel/iban-checksum-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Mitselwixel/iban-checksum-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun bounty
[Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9):
validate a bulk file of candidate IBANs as fast as possible (least CPU wins),
passing every hidden case.

For each input line it strips spaces, uppercases ASCII letters, and answers
`<CC> VALID` or `<CC> INVALID`, where `CC` is the first two stripped
characters when both are ASCII letters and `XX` otherwise. A candidate is
valid when its stripped length is 15–34, it matches
`^[A-Z]{2}[0-9]{2}[A-Z0-9]+$`, and the ISO 13616 mod-97 check (first four
characters moved to the end, letters expanded to 10–35) yields remainder 1.

## How it is fast

- Single pass over the raw input bytes — no per-line strings, regexes, or
  `BigInt`.
- One 256-entry byte-classification table (digit / letter value / space /
  invalid); UTF-8 multibyte bytes can never alias ASCII, so non-ASCII input
  is rejected by construction.
- The mod-97 remainder is carried incrementally through a precomputed
  97×36 transition table (no modulo per character); the first four
  characters are buffered and fed last to honour the IBAN rotation.
- As soon as a line is known invalid (bad character, wrong shape, or length
  over 34) the rest of it is skipped via a native newline search.
- Output is written into a preallocated, growable buffer in one write.
- Node standard library only (`node:fs`); minimal startup.

## Run

```sh
node main.ts
```

Reads the single `.in` file in `$MAKEFUN_INPUT_DIR` (default `/input`) and
writes the corresponding `<id>.out` file in `$MAKEFUN_OUTPUT_DIR`
(default `/output`), creating the output directory if needed. One answer
line is written per input line, including empty and spaces-only lines.

## License

MIT — see [LICENSE](LICENSE).
