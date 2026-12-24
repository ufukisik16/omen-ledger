# Roadmap: The Omen Ledger

Written 24 December 2026. A project made for the love of the book, with no revenue or growth goal.

## The idea

Fedallah tells Ahab that "Hemp only can kill thee." Ahab laughs: he hears a gallows, so he hears that he is safe. The words are kept exactly, and they kill him.

This project treats each prophecy as a contract. It sets three things side by side, each quoted from the book:

1. **The words** as they were said (chapter 117: "Hemp only can kill thee").
2. **What the hearer took them to mean** ("The gallows, ye mean.—I am immortal then").
3. **How they were kept** (chapter 135: "the flying turn caught him round the neck").

Some are never settled, and the page says so. The old Manxman says that whoever lays Ahab out will find a birthmark from crown to sole (chapter 28). Nobody ever lays Ahab out.

## Has it been done?

**Original as far as the search could tell, with the angle below.** Prophecy in the novel is well-trodden criticism, and prophecy maps exist for the Bible. The search found none for *Moby-Dick*, and nothing that separates the words, the hearing and the keeping.

| Project | What it does | What it leaves open |
|---|---|---|
| [Moby-Dick reading companion](https://github.com/vmcurotto/MobyDickCompanion) | Notes on chapters 117 and 134 say that Fedallah's prophecy comes true | The exact words on both sides, and every other prophecy |
| [onmobydick.com](https://onmobydick.com/study-guide) | Labels two relationships "Prophecy & omen" | Any fulfilment |
| [Student edition](https://github.com/JD-Jones-ASES/moby-dick-portal) | Tags whole chapters as prophecy | The prophecies themselves |
| [Viz.Bible, Fulfilled](https://viz.bible/fulfilled-gallery/) | Draws lines from biblical prophecies to their fulfilment | *Moby-Dick*, and the gap between hearing and keeping. The line diagram is theirs, so don't copy it |

The search covered the web and GitHub on 24 December 2026, and the closest matches were opened where possible. It did not cover the scholarship properly, so "not found" does not mean "does not exist".

## Now, next, later

There are no dates. Each step starts when the one before it holds up.

| | What changes for the reader | What gets built | How we know |
|---|---|---|---|
| **Now** | Every claim can be checked against the book | Story 1: the text, the entries and a checker | Prophecies and omens with every stated side quoted and located: at least 12, hoping for 18 |
| **Next** | Readers see how each prophecy keeps its word | Story 2: the finished page, in one file | You open it and it shows you something new |
| **Later** | More of the book opens up | Prophecies inside Melville's other books; a print version of the ledger. | Only if you want more after using it |

**Stop after story 1 if** fewer than 12 entries can be quoted, or fewer than 5 show a gap between what was heard and what was kept.

## What could sink it

| Assumption | Impact | Uncertainty | How it is tested |
|---|---|---|---|
| Enough prophecies have a quotable outcome | High | Medium | Story 1 counts them |
| The gap between hearing and keeping appears beyond Fedallah | High | High | Story 1 needs at least 5 cases |
| The page shows something a rereader hadn't noticed | High | High | You judge the finished page |

The targets are guesses made before a full count.

## How it is built

- **By agents, unattended.** BMAD's `bmad-build-auto` plans, builds, reviews and commits one story at a time. It stops if a story is blocked or the stop rule above applies.
- **You check once, at the end.** The entries are drafted by the builder. They stay marked as unchecked until you have read them.
- **Nothing is pushed or published** without your say.
- **JavaScript and React**, with the entries in a YAML file, like the *Benito Cereno* reader.
