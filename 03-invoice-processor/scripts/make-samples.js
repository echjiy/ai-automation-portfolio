// Generates sample invoice PDFs (fictional suppliers) into ./samples so you can test the processor.
// Usage: npm run samples
import { mkdirSync, writeFileSync } from "node:fs";

// Builds a tiny, valid one-page PDF from lines of text. No libraries needed.
function makePdf(lines) {
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  let y = 780;
  const ops = lines.map(([text, size = 11, gap = 18]) => {
    const op = `BT /F1 ${size} Tf 60 ${y} Td (${esc(text)}) Tj ET`;
    y -= gap;
    return op;
  }).join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${Buffer.byteLength(ops, "latin1")} >>\nstream\n${ops}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

function invoice({ vendor, address, number, date, due, items, taxRate = 0.12, statedSubtotal, statedTotal }) {
  const subtotal = statedSubtotal ?? items.reduce((s, i) => s + i.qty * i.price, 0);
  const tax = Math.round(subtotal * taxRate * 100) / 100;
  const total = statedTotal ?? subtotal + tax;
  const money = (n) => "PHP " + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return makePdf([
    [vendor, 20, 26], [address, 10, 14], ["(Sample invoice - fictional supplier)", 9, 34],
    ["SALES INVOICE", 16, 24],
    [`Invoice No: ${number}`], [`Invoice Date: ${date}`], [`Due Date: ${due}`, 11, 22],
    ["Bill To: Bukid Brew Cafe, Purok 3, Sample City", 11, 30],
    ["Description                         Qty      Unit Price        Amount", 10, 16],
    ["-----------------------------------------------------------------------", 10, 16],
    ...items.map((i) => [`${i.desc.padEnd(34)} ${String(i.qty).padStart(4)}   ${money(i.price).padStart(14)}   ${money(i.qty * i.price).padStart(14)}`, 10, 16]),
    ["-----------------------------------------------------------------------", 10, 20],
    [`Subtotal: ${money(subtotal)}`], [`VAT (12%): ${money(tax)}`], [`TOTAL DUE: ${money(total)}`, 13, 30],
    ["Payment terms: 15 days. Thank you for your business!", 10],
  ]);
}

mkdirSync("samples", { recursive: true });

// 1) Clean invoice — everything adds up.
writeFileSync("samples/invoice-mindanao-beans.pdf", invoice({
  vendor: "Mindanao Beans Trading", address: "12 Coffee Road, Sample City", number: "MBT-2026-0412",
  date: "2026-12-01", due: "2026-12-16",
  items: [{ desc: "Robusta beans, 10kg sack", qty: 3, price: 4200 }, { desc: "Arabica beans, 5kg bag", qty: 2, price: 3900 }],
}));

// 2) Math error — the stated total does not match subtotal + VAT.
writeFileSync("samples/invoice-greenleaf-packaging.pdf", invoice({
  vendor: "GreenLeaf Packaging Co.", address: "88 Industrial Ave, Sample City", number: "GLP-55871",
  date: "2026-12-03", due: "2026-12-18",
  items: [{ desc: "Paper cups 12oz (1000 pcs)", qty: 4, price: 1850 }, { desc: "Kraft paper bags (500 pcs)", qty: 2, price: 1200 }],
  statedTotal: 11980,
}));

// 3) Duplicate — same invoice number as #1 (a common double-billing mistake).
writeFileSync("samples/invoice-mindanao-beans-DUPLICATE.pdf", invoice({
  vendor: "Mindanao Beans Trading", address: "12 Coffee Road, Sample City", number: "MBT-2026-0412",
  date: "2026-12-01", due: "2026-12-16",
  items: [{ desc: "Robusta beans, 10kg sack", qty: 3, price: 4200 }, { desc: "Arabica beans, 5kg bag", qty: 2, price: 3900 }],
}));

console.log("Created 3 sample invoices in ./samples");
