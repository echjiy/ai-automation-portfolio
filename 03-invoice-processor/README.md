# InvoiceIQ — AI Invoice Processor

Upload supplier invoices (PDF or a phone photo). Claude reads them and extracts the vendor, invoice number, dates, line items and totals. Then **plain code** checks the math, looks for duplicates and overdue dates, and flags anything that needs a person. Export everything to a spreadsheet.

**Stack:** Node.js + Express · Claude API (PDF + image input, structured outputs) · plain HTML/JS drag-and-drop UI · CSV export

## Run

```powershell
npm install
```

```powershell
npm run samples
```

```powershell
npm start
```

Open http://localhost:3003 and drag in the three files from the `samples` folder:

| File | What should happen |
|---|---|
| `invoice-mindanao-beans.pdf` | ✅ Ready to pay |
| `invoice-greenleaf-packaging.pdf` | ⚠️ Total is ₱1,004 higher than subtotal + VAT |
| `invoice-mindanao-beans-DUPLICATE.pdf` | ⚠️ Same vendor and invoice number as an earlier one, so don't pay twice |

In demo mode, only these sample files are recognised. With an API key, any invoice or receipt works. Try a photo of a real receipt.

## The key design idea

> **AI reads; code checks.**

Claude is very good at reading messy documents, but you shouldn't trust any AI with arithmetic you can verify yourself. So:
1. Claude is told to **copy numbers exactly as printed**, even if they look wrong, and to use `null` instead of guessing.
2. JavaScript then checks: line items × quantities, line items vs subtotal, subtotal + tax vs total, duplicate invoice numbers, due dates, and a "manager approval" threshold.

That is the kind of judgment this job asks for: knowing where AI helps and where it shouldn't be trusted.

Other details: file type and size are checked, the schema forces a consistent JSON shape, and if extraction fails the user gets a clear message.

## Ideas for v2 (build one yourself)

- Watch a Gmail label or Google Drive folder and process new invoices automatically
- Push approved invoices to Google Sheets or accounting software (Xero / QuickBooks API)
- Let a user correct an extracted field and keep the correction
- Track accuracy: compare Claude's output with the correct values on 20 real receipts

## Case study (fill in with your own words and real numbers)

- **Problem:** _e.g. a small business owner types supplier invoices into Excel by hand every week._
- **What I built:** _…_
- **How I used Claude:** _…_
- **Accuracy I measured:** _e.g. X of Y fields correct on Z real receipts_
- **Demo video:** _Loom link_
