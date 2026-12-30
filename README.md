# Home repair assistant (sample)

A page to show owners of repair and cleaning companies. The visitor plays the customer in a chat. A job card fills in beside it, and at the end there is a message ready for WhatsApp.

It is a sample, not a client project. The company, prices, hours and areas are made up.

**Try it:** https://axiomyra.github.io/home-repair-sample/

## Open it

Use the link above, or download the folder and double-click `index.html`. It needs no internet, except for the "Open in WhatsApp" button.

To show it with a company's name, type the name in the box at the top right, or add `?name=Company%20Name` to the address.

## What it does

- Asks for five details: job, problem, area, time and name. One sentence can fill several of them.
- Answers questions about price, hours and areas.
- Gives the UAE emergency numbers first (checked on [u.ae](https://u.ae/en/information-and-services/justice-safety-and-the-law/handling-emergencies), 31 December 2026) when someone describes fire, smoke, gas or an electric shock, and marks the job as urgent.
- Notes anything it does not understand for a person. It does not guess.

## What it does not do

- It follows a script and matches English words. There is no live AI.
- It does not check a calendar, take payment or confirm a visit.
- The customer still has to press send in WhatsApp.
- Nothing typed is saved or sent by the page.

## Change it for a real company

Edit `CONFIG` at the top of `assistant.js`: name, hours, starting prices, areas and cities. A real version also needs the company's WhatsApp number in the link in `index.html`, and the owner's check of every answer.

## Test it

`node --test test.js` (needs Node.js)

Font: National Park, SIL Open Font License, in `fonts`.