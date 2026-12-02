# Brief template: transcribe and fact-check a student's own handout answers

Fill the {{blanks}} and give one copy to each subagent with its batch list. Keep the rest as is.

## Context
A law student has the {{COURSE}} final (Prof. {{PROF}}) on {{EXAM_DATE}}. The class handouts
and in-class hypotheticals carry the student's own answers, handwritten or typed. Some of those
answers record what the professor said in class; some may be wrong or incomplete. The student
asked for an independent check of every answer.

## Your input
Your batch file lists page images (one handout page each) in {{IMAGE_FOLDER}}. Read EVERY image
in your list. The filename gives the deck and page number (e.g. Class-2-Slides_p16.jpg = "Class 2
Slides.pdf", page 16).

Reference material (read-only):
- The professor's answer keys and sample answers in {{KEYS_FOLDER}}. Where a key covers the same
  question, it outranks everything else.
- The governing text: {{e.g. the Federal Rules of Evidence at https://www.law.cornell.edu/rules/fre,
  the UCC article, the Restatement sections the course uses}}. Check every element you cite
  against the actual text. Do not cite from memory.
- The course's own slides, for the professor's framing.

## What to produce
ONE markdown file at {{OUTPUT_FOLDER}}/<BATCH>.md. Write nowhere else. Do not modify any of the
student's files.

For EACH question or sub-question on each page:

### <Deck> p<N> Q<id>: <rule(s) tested>
- **Question (transcribed):** the typed question, faithfully; compress filler only.
- **Call of the question:** the exact asking sentence(s).
- **Student's answer (transcribed):** as written. [illegible] where you can't read it; never guess
  a word that changes the meaning. "(blank)" if unanswered.
- **Verdict:** CORRECT | INCOMPLETE (right outcome, missing an element or argument the key or
  rule needs) | WRONG | CAN'T TELL.
- **Why / correct answer:** 1-4 sentences, citing the rule and quoting short operative words.
- **Source checked:** e.g. "rule text (fetched)", "practice key Q4", "slide p18".
- **Confidence:** high / medium / low.

At the END of the file:

## Question-format notes
How the professor writes these questions, from YOUR pages only, with page cites: stem
structure, call wording, what a complete answer looks like, recurring traps.

## Rule statements in the professor's framing
For each rule your pages test: the element list in the slides' and notes' words, plus the
exceptions and follow-ups the professor attaches.

## Could not verify
Anything you could not read or check, and why.

## Rules for you
- Licence to disagree: if the answer matches what looks like the professor's in-class answer but
  the rule text or a key says otherwise, flag it and explain.
- Don't invent errors. Note anything the course treats as law that isn't in the governing text
  (case law, comments), and mark it as such.
- Your final message: the output path, counts (questions / CORRECT / INCOMPLETE / WRONG / CAN'T
  TELL), and one line per WRONG item.
