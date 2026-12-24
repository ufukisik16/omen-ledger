# The Omen Ledger

[![The title page: an engraving of a whale-line rising from its tub in one open loop, above the words The Omen Ledger](docs/title-page.jpg)](https://ufukisik16.github.io/omen-ledger/)

Prophecies and omens in Herman Melville's *Moby-Dick*, held to the last letter of their word.

**[Read it here](https://ufukisik16.github.io/omen-ledger/)**, on a computer or a phone. It gives away the ending.

Fedallah tells Ahab that "Hemp only can kill thee." Ahab laughs: he hears a gallows, so he hears that he is safe. The words are kept exactly, and they kill him.

This project treats each prophecy as a contract. It sets three things side by side, each quoted from the book:

1. **The words** as they were said (chapter 117: "Hemp only can kill thee").
2. **What the hearer took them to mean** ("The gallows, ye mean.—I am immortal then").
3. **How they were kept** (chapter 135: "the flying turn caught him round the neck").

Some are never settled, and the page says so. The old Manxman says that whoever lays Ahab out will find a birthmark from crown to sole (chapter 28). Nobody ever lays Ahab out.

The ledger is a selection, not every omen in the book.

## The page

The page gives away the ending, and says so before it shows anything else. After that you choose a prophecy from the ledger, which you can search and filter, read how it was said and how it was heard, and ask to see what came of it. Every quotation links to its whole chapter.

```sh
npm install
npm run build
open dist/index.html
```

The build runs the check first and stops if it fails. It writes one file, `dist/index.html`, which holds the book, the fonts and the picture. It opens without a server and requests nothing. It keeps two things in the browser's own storage: that you have seen the warning, and which entries you have opened.

`npm run dev` serves the page while you work on it. The engravings are drawn by `uv run` on `art/engrave.py`, `art/ship.py` and `art/doubloon.py`, which write to `src/plates/`.

All 42 entries have been read against the book. If you add one, leave its `checked` field `false` until you have done the same; the page marks it as unchecked until then.

See the [roadmap](docs/roadmap.md) for what comes first, what already exists, and when to stop.

## The entries

They are in [`data/entries.yaml`](data/entries.yaml), and the notes at the top of that file explain each field.

You need Node 22.22.2 or later in the 22 line, 24.15 or later in the 24 line, or 26 or later.

```sh
npm install
npm run check
npm test
```

`npm run check` fails if any quotation isn't in its chapter exactly once, if a field is missing, unknown or at odds with the outcome, if the entries are out of the book's order, or if there are too few of them to go on (the roadmap's stop rule). When all is well it prints how many entries hold, how many show a gap between what was heard and what was kept, and how many are still unchecked. It proves that the quotations are in the book. It can't tell whether an entry reads them well.

## Text

*Moby-Dick* was published in 1851 and Melville died in 1891. The text comes from [Project Gutenberg #2701](https://www.gutenberg.org/ebooks/2701). Notes in modern editions may still be in copyright, so none are used.

`npm run extract` downloads it and writes `data/book.json`: the Etymology, the Extracts, chapters 1 to 135 and the Epilogue, with italics marked. The wording is left as Gutenberg has it. If the download has changed since the entries were made, nothing is written.

## Licence

This project is under the [MIT License](LICENSE), © 2026 Ufuk Işık. Melville's text is in the public domain in the United States. The typefaces, Literata, Libre Franklin and Abril Fatface, are under the SIL Open Font License.
