---
name: exam-mastery
description: >
  Build a law student's full final-exam study system from their own course notes: an onboarding
  interview, a chunked mastery tracker, a Socratic tutor method that Claude Code, Codex or any
  chat app can follow, the professor's question style, rule statements in the professor's
  framing, a rule-ID drill checked page by page against the student's notes, an optional grading
  of the student's own handout answers, and an optional live Claude Code side panel for that one
  course. Use when a student says "help me study for my <course> final", "lock in on <course>",
  "set up exam prep", "build me a drill / tracker for <course>", or "resume studying".
---

# Exam mastery

A study system for one law-school final, built from the student's own materials. It produces a
`Mastery` folder inside the course folder; every AI app the student uses drills from that folder
and records progress in it.

Paths below that start with `templates/`, `tools/` or `references/` are inside this skill's own
folder (the base directory shown when the skill loads).

## The principles (keep these through every step)

- **The course defines the universe, not the rule book.** Every drill item, rule statement and
  weakness points back to where it was taught (deck and page, a key, or the student's own answer).
  A drill built from the rule book alone drifts past the course and pads the count.
- **The professor's materials outrank you.** Keys, sample answers and the professor's framing win
  over general doctrine. Flag anything that came only from outside the course.
- **Counts in the student's units.** "46 rules (74 drill lines, because 8 rules split into parts)",
  never an inflated headline.
- **Plain English, honest status.** Say what was checked and what wasn't.
- **One question at a time when tutoring.** The full tutor rules are in `templates/TUTOR.md`.

## Step 0: onboarding (always first, even if the student says "just start")

If a `Mastery/tracker.json` already exists for the course, skip to "Resuming". Otherwise interview
the student. Use a question tool with options where you have one; otherwise ask in chat, a few
questions per message. Don't build anything until the plan in Step 1 is approved.

1. **The course:** name, professor, the exam date and time.
2. **AI rules:** "Does your school's honor code, or this professor, limit AI use for studying?"
   If there is a limit, follow it; if they're unsure, suggest they check before going further.
3. **The exam format:** each part (multiple choice, short answer, essay), its count or word or
   character limit, its minutes; open or closed book; the answer structure the professor wants
   (IRAC, CRAC...).
4. **Scope:** is there an exam-review deck or a list of what is and isn't tested? Any rule changes
   (amendments, new cases) the professor flagged?
5. **Where the materials are:** the folder path(s). What kind: slides (typed or with handwritten
   notes), an outline, class notes, casebook notes, practice exams, keys, sample answers, a
   rubric. If they're on the course website (Canvas etc.), ask the student to download them into
   the course folder; if you have browser tools and they ask you to fetch them, list the files and
   get a yes on the batch (names and sizes) before downloading anything, since a "preview" link
   can save a file.
6. **Their own answers:** did they write answers on handouts or practice questions they'd like
   graded? (Optional step 5 below.)
7. **How they like to study.** Offer the default ladder: (a) recognize which rule is which, then
   (b) state each rule's elements from memory, then (c) rapid-fire short fact patterns, then (d)
   the professor's trap versions. Ask if they want anything different, and how many hours a day
   they have until the exam.
8. **Which apps:** Claude Code desktop app (the side panel works there), Claude Code in a terminal,
   Codex, a chat app. Do they want the live side panel? (Claude Code only; optional.)

## Step 1: the plan (show it, get a yes)

In chat, before building: the exam date, format and days left at the top; then the files you'll
build (table below), which optional steps are in, the order, and a rough time for each. Mention
anything you couldn't find (no keys, no scope slide) and what you'll do instead.

| File | What it is |
|---|---|
| `CLAUDE.md`, `AGENTS.md` | Tells Claude Code and Codex to follow TUTOR.md when the student says "study" or "resume" |
| `TUTOR.md` | The method, tutor rules, strict 0-5 mastery levels, how to update the tracker |
| `tracker.json` | Units, chunks, levels, checks, weaknesses, sessions |
| `QUESTION-STYLE.md` | How this professor writes and grades questions |
| `RULES.md` | Rule statements per chunk, in the professor's framing, with sources |
| `RULE-ID-DRILL.md` | Which rule is which, 4 rounds, with a "Taught" column |
| `ANSWER-CHECK.md` | (optional) the student's own answers, graded |
| `.claude/skills/<course>-tracker/` | (optional) the live side panel |

## Step 2: read every source, handwriting included

Read all of it before writing anything. Save extracted text, one `.txt` per document with
`=== pN` page markers, in a scratch folder: every later step searches it.

- **Word files (.docx):** `python3 tools/docx2txt.py <files...> --out <scratch folder>` on any
  computer (on Windows the command is `py` instead of `python3`). It keeps tables, bullets and
  footnotes. On macOS `textutil -convert txt -stdout <file>` also works and reads old .doc files;
  elsewhere, ask the student to re-save a .doc as .docx or PDF. No Python? Read the files with
  your own file tools if they can, or ask the student to save them as PDF.
- **PDFs, typed:** your file-reading tool works. On macOS, `tools/pdftext.swift` prints the
  embedded text with page markers.
- **PDFs with handwriting or scanned pages:** text extraction misses the handwriting, and the
  handwriting is often where the exam-relevant material is (the professor's hypos, emphasis,
  "argue both sides"). Check one page first to see which layer you're reading.
  - On macOS, compile the tools with `swiftc -O tools/<name>.swift -o <scratch>/<name>`:
    `ocr <pdf>` runs Apple's text recognition on every page (typed text and handwriting) and
    prints `=== pN` markers; about 2 minutes for 48 decks with 8 running in parallel. `render1
    <pdf> <prefix> <width> <pages...>` renders pages as JPEGs; `tile <pdf> <prefix> <first>
    <last>` makes 2x2 contact sheets (a quarter of the cost to look at); `feat <pdf>` scores
    each page for ink and colour, which helps find the pages the student wrote on.
  - On Windows and Linux, read the PDF pages as images with your file-reading tool, 20 pages at a
    time, and write down what each page says, handwriting included, as `=== pN` blocks in the
    `.txt` file. Slower and costlier, so tell the student that up front and start with the decks
    the scope covers; offer to skip decks with no handwriting, whose embedded text your
    file-reading tool already gets.

## Step 3: question style

From the practice exams, keys, sample answers and the review deck, write `QUESTION-STYLE.md` using
`references/question-style-template.md`. Every claim cites its source.

## Step 4: chunk the course and write the tracker

Copy `templates/tracker.example.json` to `Mastery/tracker.json` and replace the example unit.
- Units follow the course's own order; chunks are 1-6 closely related rules, doctrines or tests,
  about 3-6 per unit. Each chunk gets a short `name` (about 30 characters), `rules`, a short
  `cite` and its class number.
- `exam` is ISO time with timezone; `examLabel` is the panel header ("Con Law final · Thu May 6,
  9 am"). All levels start at 0.

## Step 5 (optional): grade the student's own answers

Render the pages they answered on (`render1`, or the PDF pages directly). Split them into batches
of about 20 pages, and run one subagent per batch with `references/answer-check-brief.md`, the
blanks filled. Each writes CORRECT / INCOMPLETE / WRONG / CAN'T TELL per question with the source
it checked. **Re-check every WRONG verdict yourself** before telling the student. Then write
`ANSWER-CHECK.md`: the counts, a table of wrong answers (where, their answer, the correct answer,
the chunk), incomplete answers grouped by chunk with what was missing, and the patterns across
them. Put the counts in the tracker's `answerCheck` and each wrong or incomplete point into its
chunk's `weaknesses`, with "WRONG:" lines last (the panel's watch list shows the last one).

## Step 6: rule statements

`RULES.md`: per chunk, each rule as an element list in the professor's words, with the exceptions
and follow-ups the professor attaches, and a source line. Fill gaps from the extracted notes, not
from memory; mark anything that came only from outside the course.

## Step 7: the rule-ID drill, checked against the notes

Build `RULE-ID-DRILL.md` from the scope list, not the rule book:
- Round 1: rule name or number to what it covers, grouped by unit. Round 2: description to rule.
  Round 3: a one-line fact to the rule it triggers. Round 4: confusable pairs and how to tell them
  apart. For case-heavy courses, cases and their holdings work the same way.
- **Verify every item.** Write an items file (one line per item: `Name | regex | regex ...`) and
  run `python3 tools/coverage.py <text folder> <items file>` (`py` on Windows). It lists where each
  item appears and which items were never found. Without Python, search the text folder with your
  own search tool, item by item, and keep the same record. Cut those (or ask the student), add taught items you missed, and
  fill a "Taught" column (deck and page) so the student can check the drill without trusting you.
- Put the true count, in the student's units, at the top of the drill.
- Include the drill's run rules: one item per message, mixed order; pass = names the subject;
  a miss gets the answer in one line and comes back within 5 questions; log each item in the
  tracker as mode "id"; a chunk reaches level 1 when every rule in it has passed twice. While a
  question is open it sits in the tracker's `current` field, and every drill turn writes the tracker
  (TUTOR.md, "Every turn of a drill"); the side panel's guard enforces it.

## Step 8: the tutor files

Fill the `{{blanks}}` in `templates/TUTOR.md` and `templates/CLAUDE.md`, and save them in
`Mastery/` as `TUTOR.md`, `CLAUDE.md` and `AGENTS.md` (same text; Codex reads AGENTS.md). Copy
`templates/LICENSE-janestreet-socratic-tutor.md` next to them. Apply the student's own method from
onboarding question 7 if it differs from the default ladder, and delete the lines about any file
you didn't build (for example `ANSWER-CHECK.md`, or the panel in an app without one).

## Step 9 (optional): the live side panel (Claude Code)

A panel beside the chat that redraws from `tracker.json` within 2 seconds of every save:
a mastery ring and countdown, unit cards with level pips, a watch list and the answer-check bar.

- **Install it for this course only:** `bash tools/new-panel.sh "<Mastery folder>" "<Course>"
  <command> "<folder text>"`, e.g. `... "Con Law" conlaw "/Con Law"`. It copies
  `templates/side-panel` into `<Mastery>/.claude/skills/<command>-tracker` and fills the blanks.
  On Windows run the PowerShell version instead: `powershell -ExecutionPolicy Bypass -File
  tools\new-panel.ps1 -MasteryFolder "<Mastery folder>" -Course "<Course>" -Command <command>
  -FolderText "/<course folder name>"`. If neither script runs, do it by hand: copy the folder and
  replace `__PLUGIN__`, `__COURSE__`, `__COMMAND__`, `__CWD_MATCH__` and `__TRACKER_PATH__`
  (forward slashes) in `.claude-plugin/plugin.json`, `hooks/register.tsx` and `types/index.d.ts`.
- **Tell the student the one manual step:** open a new Claude Code session with the `Mastery`
  folder as its folder, accept "trust this folder" if asked, and type `/reload-plugins` if the
  panel doesn't appear. Claude can't accept the trust prompt for them. After that, `/<command>`
  reopens the panel. It loads only in that folder's sessions, never anywhere else.
- **Never** install it through `CLAUDE_CODE_PLUGIN_DIRS` or the user's global settings: that loads
  it in every session.
- If you can run `node` and `qlmanage` (macOS), preview the drawing before handing it over: import
  `hooks/dashboard.ts` with `node --experimental-strip-types`, write the SVG, render it with
  `qlmanage -t -s 900`, and look at it. `claude plugin validate <panel folder>` checks the files.
- The panel draws as a plain image so it fills the pane at any width; don't add a fixed width,
  height or `isInteractive` to the `Svg` (those keep it from growing).
- The panel was built and tested with Claude Code 2.1.334 (December 2026). If a later version
  refuses it, report what the validator says, and the study system still works without it.

## Step 10: hand over, then start

Before handing over, check: every drill item and rule has a source; counts are in the student's
units; the scope matches the professor's list; you re-checked every WRONG grade; the panel (if
any) was validated. Then tell the student, in plain English, what was built, what was checked,
what wasn't, and how to start: "say 'study' or 'resume' in any session in the Mastery folder."
Start the rule-ID drill if they want to.

## Resuming

When a `Mastery` folder exists: read `TUTOR.md` and follow it exactly, read `tracker.json`, start
with `focus` or the weakest chunks and the watch list, and update the tracker after every graded
answer. Read the file fresh before each write; another app may have written to it.
