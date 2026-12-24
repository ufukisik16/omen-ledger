# Hemp Only

Every prophecy and omen in Herman Melville's *Moby-Dick*, held to the last letter of its word.

**Status:** the text, the entries and the check are done. The page is not built yet. **The 42 entries were drafted by an AI agent and are unchecked:** each stays marked `checked: false` until a person has read it against the book.

Fedallah tells Ahab that "Hemp only can kill thee." Ahab laughs: he hears a gallows, so he hears that he is safe. The words are kept exactly, and they kill him.

This project treats each prophecy as a contract. It sets three things side by side, each quoted from the book:

1. **The words** as they were said (chapter 117: "Hemp only can kill thee").
2. **What the hearer took them to mean** ("The gallows, ye mean.—I am immortal then").
3. **How they were kept** (chapter 135: "the flying turn caught him round the neck").

Some are never settled, and the page says so. The old Manxman says that whoever lays Ahab out will find a birthmark from crown to sole (chapter 28). Nobody ever lays Ahab out.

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
