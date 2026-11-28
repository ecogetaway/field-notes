# Build 2036: Submission Checklist

**Entry:** Kisan Saarthi MP, a farm carbon and cost advisor for Madhya Pradesh farmers
**Frontier:** 02, Climate & Clean Energy (decarbonisation)
**Deadline:** Mon 30 Nov 2026 (registration and prototype submission both close that day)
**Event page:** https://hack2skill.com/event/build2036

Last updated: 27 Nov 2026

---

## 1. What Hack2skill asks for

From the event page and FAQ (read 23 Nov 2026):

| Item | What it means for us | Status |
|---|---|---|
| Working AI-enabled prototype | A live link judges can open, plus the code on GitHub | Live: https://fieldbuild.netlify.app (AI on since 27 Nov; ?demo opens the Vidisha sample farm); code in repo field-notes (private until just before submitting, then public) |
| Architecture | One diagram and one page on how the parts fit | ARCHITECTURE.md |
| Impact case | Problem, who it helps, numbers with sources, how it scales in MP | IMPACT_CASE.md (all figures sourced) |

What the Hack2skill submission form asks for (read on the dashboard, 27 Nov 2026):

- [x] Challenge: Climate & Clean Energy
- [x] Prototype Brief, up to 1,024 characters: drafted (FORM_TEXTS.md, kept outside the repo)
- [x] Tech stack, up to 1,024 characters: drafted (FORM_TEXTS.md, kept outside the repo)
- [ ] GitHub repo link, must be **public**: make field-notes public just before submitting
- [x] Demo video link (1 min 56 s, Google Drive, anyone with the link): https://drive.google.com/file/d/1kGmQALUqRBcpifUvd_oAY50kUlp9ODiQ/view?usp=sharing
- [x] Deployed link (optional): https://fieldbuild.netlify.app
- [ ] Solution deck as PDF, 5 MB or less, on the Hack2skill template: export the PPTX to PDF (video link already on slide 15)
- [x] AI tools are allowed; reusing earlier work is allowed
- [x] Team: Vipers Team, two members

## 2. Things only you can do

- [x] Register on Hack2skill (done 24 Nov) and form the team
- [x] Anthropic API key in Railway (27 Nov; $5 credit, auto-reload off). Check the balance before judging (1–2 Dec)
- [x] Team name on slide 1: Vipers Team (confirmed 28 Nov)
- [x] Video uploaded (Google Drive, 28 Nov) and its link added to slide 15; paste the same link into the form
- [ ] Make the repo public, export the deck PDF, fill in the form and press **Submit**

## 3. Our honesty rules for the submission

These matter because judges will test numbers.

1. Every carbon number comes from code using a published emission factor. The source is named in `src/lib/factors.js` and in the impact case.
2. The AI never makes up numbers or chooses the steps. The code does the maths and picks the steps; the AI explains them.
3. Anything we assume (for example, straw per acre) is labelled as an assumption in the app and in the docs.
4. No mock "carbon credit earnings" or invented buyers. Mandi prices are sample data in the prototype and are labelled "sample prices" on screen; MSP is official.
5. The submission describes the idea as coming from our brainstorming and work experience.

## 4. Submission day (Mon 30 Nov)

The plan is to submit in the last hours so the idea is not visible early. A reminder is set for 6:00 PM IST.

| Time (IST) | Step |
|---|---|
| About 2:00 PM | Wispr entry first (separate project), buffer until 4:00 PM |
| 6:00 PM | Reminder: check the live app, make the repo public, export the deck PDF |
| By about 9:00 PM (suggested) | Fill in the form and press Submit (closes 11:59 PM) |

## 5. Final checks before pressing Submit

- [ ] Live link opens on a phone and a laptop
- [ ] Works in Hindi and English
- [ ] The AI is on (advice card shows "AI सलाह"); if it ever fails, the app shows "demo mode" with template text and the same numbers
- [ ] Every number on screen has a source or an "assumption" label
- [ ] README explains how to run it
- [ ] Architecture diagram and impact case attached
- [ ] Video plays and is within the time limit (if required)
