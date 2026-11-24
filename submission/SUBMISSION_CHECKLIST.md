# Build 2036: Submission Checklist

**Entry:** Kisan Saarthi MP, a farm carbon and cost advisor for Madhya Pradesh farmers
**Frontier:** 02, Climate & Clean Energy (decarbonisation)
**Deadline:** Mon 30 Nov 2026 (registration and prototype submission both close that day)
**Event page:** https://hack2skill.com/event/build2036

Last updated: 23 Nov 2026

---

## 1. What Hack2skill asks for

From the event page and FAQ (read 23 Nov 2026):

| Item | What it means for us | Status |
|---|---|---|
| Working AI-enabled prototype | A live link judges can open, plus the code on GitHub | Live: https://fieldbuild.netlify.app (demo mode until API key added); code in private repo field-notes |
| Architecture | One diagram and one page on how the parts fit | Draft: ARCHITECTURE.md |
| Impact case | Problem, who it helps, numbers with sources, how it scales in MP | Draft: IMPACT_CASE.md (2 items to verify) |

The detailed submission guidelines are "shared on the Hack2skill platform", which means they may only be visible after you register. **Check them as soon as you register** for:

- [ ] Submission format (form fields, file types, page or word limits)
- [ ] Whether a pitch deck (PPT/PDF) is required
- [ ] Whether a demo video is required, and its maximum length
- [ ] Whether the GitHub repo must be public
- [ ] Whether a live deployed link is required
- [ ] Rules on using AI tools while building (the event page says nothing)
- [x] Rules on reusing earlier work (allowed)
- [ ] Team rules (the page says "Solo"; the FAQ says it is not confirmed)

## 2. Things only you can do

- [ ] **Register** on Hack2skill for Build 2036 (closes 30 Nov)
- [ ] **Choose Frontier 02** and lock the problem statement on the platform
- [ ] **Anthropic API key:** create one at console.anthropic.com and put it in `.env` (see README). Without a key the app runs in a clearly labelled demo mode, which is weaker for judging.
- [ ] Decide on a **public GitHub repo** name and create it
- [ ] Record the **demo video** (if required) in your own voice
- [ ] Press **Submit** on Hack2skill

## 3. Our honesty rules for the submission

These matter because judges will test numbers.

1. Every carbon number comes from code using a published emission factor. The source is named in `src/lib/factors.js` and in the impact case.
2. The AI never makes up numbers. It picks and explains actions; the code does the maths.
3. Anything we assume (for example, straw per acre) is labelled as an assumption in the app and in the docs.
4. No mock "carbon credit earnings" or invented buyers. Mandi prices are sample data in the prototype and are labelled "sample prices" on screen; MSP is official.
5. The submission describes the idea as coming from our brainstorming and work experience.

## 4. Day plan

| Day | Date | Goal |
|---|---|---|
| Mon | 23 Nov | Checklist, project set-up, carbon calculator |
| Tue | 24 Nov | AI advisor (Hindi/English), farmer screen |
| Wed | 25 Nov | Weather timing, polish, test with real MP inputs |
| Thu | 26 Nov | Deploy live link; architecture diagram |
| Fri | 27 Nov | Impact case; deck (if required) |
| Sat | 28 Nov | Demo video (if required); final checks |
| Sun | 29 Nov | Buffer; submit early |
| Mon | 30 Nov | Last day. Do not plan to submit today |

## 5. Final checks before pressing Submit

- [ ] Live link opens on a phone and a laptop
- [ ] Works in Hindi and English
- [ ] Demo mode is clearly labelled if the AI key is off
- [ ] Every number on screen has a source or an "assumption" label
- [ ] README explains how to run it
- [ ] Architecture diagram and impact case attached
- [ ] Video plays and is within the time limit (if required)
