# Bukid Brew Café — Business Website

**Live:** https://echjiy.github.io/ai-automation-portfolio/ (the contact form needs LeadFlow deployed; until then it shows a friendly "couldn't send" message)

A responsive website for a (fictional) local café: hero, menu, catering packages, hours, and a contact form. The form is connected to **LeadFlow (Project 2)**, so every enquiry is scored by AI and lands in the team's inbox automatically.

**Stack:** plain HTML, CSS and JavaScript, with no framework or build step. A tiny Node server is included for local preview only.

## Run

```powershell
npm start
```

Open http://localhost:3004. To test the contact form end to end, also run Project 2 (`npm start` in `02-lead-automation`), then submit the form and watch the lead appear at http://localhost:3002.

## What to point out

- **Mobile-first and responsive:** the menu collapses into a button on phones
- **Accessible:** skip link, real labels on every field, visible focus, error messages read by screen readers (`aria-live`, `aria-invalid`)
- **Form handling:** checked in the browser *and* on the server, honeypot field for bots, friendly message if the server is down
- **Integration:** the webhook URL lives in `config.js`, so it can point at a deployed LeadFlow without touching the code

## Deploy

Upload this folder to Vercel, Netlify or GitHub Pages (`server.js` isn't needed there). Then set `config.js` to your deployed LeadFlow webhook URL.

## Ideas for v2 (build one yourself)

- **Rebuild it for a real local business** (a relative's shop, a café near you) with their real menu and photos, for free in exchange for a testimonial. This is the most valuable upgrade you can make to your portfolio.
- Add an online order or reservation form
- Add a Facebook Messenger / WhatsApp chat button
- Score 90+ on Lighthouse (performance, accessibility, SEO) and screenshot it

## Case study (fill in with your own words)

- **Client / problem:** _…_
- **What I built:** _…_
- **How I used Claude:** _…_
- **Result:** _e.g. the owner's feedback, number of enquiries received_
- **Live link + demo video:** _…_
