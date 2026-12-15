# AI Automation Portfolio

Four working projects that show I can build business tools with AI (Claude): a full-stack internal tool, an API automation workflow, an AI document processor, and a business website connected to that automation.

| # | Project | What it shows | Port |
|---|---|---|---|
| 1 | [ShopDesk](01-shopdesk-dashboard/) — inventory & orders dashboard | Front end + back end, database, login, AI assistant over business data | 3001 |
| 2 | [LeadFlow](02-lead-automation/) — AI lead automation | Webhooks, API integration (Claude, Slack), workflow design, human-in-the-loop | 3002 |
| 3 | [InvoiceIQ](03-invoice-processor/) — AI invoice processor | AI document extraction + code-based checks, spreadsheet export | 3003 |
| 4 | [Bukid Brew](04-cafe-website/) — café website · **[live site](https://echjiy.github.io/ai-automation-portfolio/)** | Responsive, accessible site whose contact form feeds Project 2 | 3004 |

**How they connect:** a customer fills in the contact form on the café website (4). The form posts to LeadFlow's webhook (2), where Claude scores the lead and drafts a reply for a person to approve. ShopDesk (1) and InvoiceIQ (3) run the back office.

```
Website form (4) ──webhook──▶ LeadFlow (2) ──▶ Claude scores + drafts reply ──▶ save ──▶ Slack alert ──▶ human approves
Supplier invoices ──upload──▶ InvoiceIQ (3) ──▶ Claude extracts data ──▶ code checks math & duplicates ──▶ CSV
Shop staff ──login──▶ ShopDesk (1) ──▶ products / orders / stock (SQLite) ──▶ "Ask about your business" (Claude)
```

## Run it

Requirements: [Node.js](https://nodejs.org) 22.5 or newer.

Each project runs on its own. Open a terminal in a project folder and run:

```powershell
npm install
```

```powershell
npm start
```

Then open the URL it prints. Project 4 has no dependencies, so `npm start` is enough there.

### Demo mode vs live AI

Every project works **without an API key** in *demo mode*: rule-based logic stands in for Claude, and the page says "AI: demo mode". This means anyone can run the code for free.

To use real Claude:

1. Create an API key at [console.anthropic.com](https://console.anthropic.com) (paid, usually just a few pesos per request for these projects).
2. In the project folder, copy `.env.example` to `.env`.
3. Put your key after `ANTHROPIC_API_KEY=` and restart with `npm start`.

Never commit `.env`. The `.gitignore` already excludes it.

## Put it on GitHub

1. Create an empty repository on GitHub (e.g. `ai-automation-portfolio`).
2. In this folder:

```powershell
git init
```

```powershell
git add .
```

```powershell
git commit -m "AI automation portfolio: 4 projects"
```

```powershell
git branch -M main
```

```powershell
git remote add origin https://github.com/echjiy/ai-automation-portfolio.git
```

```powershell
git push -u origin main
```

## Deploy (optional, free tiers)

- **Project 4 (website):** Vercel, Netlify or GitHub Pages — upload the folder as a static site.
- **Projects 1–3 (Node servers):** Render or Railway. Set `ANTHROPIC_API_KEY` in their dashboard, not in code. Note: their free tiers can wipe local files on restart, so for a long-lived demo, move storage to a hosted database (Supabase is a good next step — see each project's "Ideas for v2").
- After deploying LeadFlow, change `04-cafe-website/config.js` to its public webhook URL and add the website's domain to LeadFlow's `ALLOWED_ORIGINS`.

## Before you show this to an employer

- [ ] **Read every file and run every project yourself.** In interviews you'll be asked how it works. "Claude built it and I directed, tested and fixed it" is the right story for this role, but only if you can explain each part.
- [ ] Make one real improvement to each project yourself, with Claude's help (ideas are in each README). That gives you your own story to tell.
- [ ] Record a 2–3 minute Loom video per project.
- [ ] Fill in the **Case study** section in each project README, using real numbers from your own testing. Don't invent results.
- [ ] Change the test login in Project 1 (`.env`) before deploying anywhere public.
