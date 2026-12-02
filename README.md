# Exam mastery: a final-exam study system for law school, built from your own notes

You tell Claude which course you're studying for, and it interviews you, reads your course materials
(slides, handwritten notes, practice exams, keys), and builds a study folder for that one final:

- **A rule-ID drill.** Can you tell which rule is which? Every item lists the deck and page where
  it was taught, so nothing comes from outside your course.
- **Rule statements** for every rule, in your professor's framing.
- **A guide to how your professor writes and grades questions,** built from the practice exams and keys.
- **An optional check of your own answers.** If you wrote answers on handouts or practice
  questions, they're graded against the keys and the rules, and anything wrong goes on your list of
  weak spots.
- **A tutor** that asks one question at a time, doesn't hand you the answer, and tracks a strict
  0-5 mastery level for every chunk of the course. Claude Code and Codex both work from the same files.
- **An optional live side panel** in the Claude Code desktop app. It shows your mastery, a countdown
  to the exam and your weak spots, and it updates as you answer. It appears only in that course's
  study sessions. Each graded answer gets a sound, a pop-up and a green, red or amber flash. Above your typing bar, 10 small circles fill in light green with each correct answer in a row; the tenth sets off confetti and a fanfare.
  In those sessions it also hides Claude Code's suggested next reply, which can give answers away.

## What you need

- **Claude Code** (desktop app or terminal). The side panel needs the desktop app.
- **Your course materials in a folder** on your computer. Download them from Canvas or your course
  site first.
- **A Mac reads handwritten notes fastest.** It uses Apple's built-in text recognition. On Windows or
  Linux, Claude reads the pages as images instead, which is slower and uses more of your plan.
- **Optional:** Codex or another AI app, if you want to study there too.

### On Windows

Everything works on Windows: the interview, the drills, the tutor, the tracker and the side panel.
A few things differ:

- **Reading handwritten notes is slower.** The fast note reader uses Apple's text recognition,
  which only exists on Macs. On Windows, Claude looks at each page as an image. That's slower and
  uses more of your plan, so it starts with the decks your exam covers and can skip decks that have
  no handwriting.
- **Install Python if you can** (python.org, or the Microsoft Store). Two helpers use it: one
  reads Word files, and one checks every drill item against your notes. Without it, Claude does the
  same jobs with its own tools, more slowly.
- **Old .doc files** (Word 97-2003): open them in Word and save them as .docx or PDF.
- **The side panel** installs with a PowerShell script that Claude runs for you. If Windows asks
  whether to allow it, or Claude Code asks permission to run it, that's the script. Nobody has tested it on a Windows computer yet. If it
  fails, Claude can set the panel up by hand.

## Install

In Claude Code, type:

```
/plugin install law-exam-mastery --marketplace xyudifjvs/law-exam-mastery
```

Answer `y` to add the marketplace, then choose where to install it (for yourself is fine).

## Use it

Start a Claude Code session in your course folder and say:

```
help me study for my <course> final
```

Claude asks about your exam, your notes and how you like to study, shows you a plan, and builds
the study folder once you say yes. After that, in any session in the `Mastery` folder, say `study`
or `resume`.

If you set up the side panel, Claude walks you through one step only you can do: open a session in
the `Mastery` folder and accept "trust this folder".

## Before you use it

- **Check your school's honor code and your professor's AI rules.** Claude asks about this first.
- **Don't share your course materials.** Your study folder holds summaries of your professor's
  materials and your own answers. This repository holds only the empty system.
- **Check what it builds.** Everything points back to a page in your notes so you can verify it. The
  tutor can still be wrong, and your professor's keys win.

## Credits

The tutoring rules and the 0-5 mastery ladder are adapted from Jane Street's `socratic-tutor`
skill (https://github.com/janestreet/agent_skills), MIT License. Its notice is in
`skills/exam-mastery/templates/LICENSE-janestreet-socratic-tutor.md`. The rest is under the MIT
License in `LICENSE`.
