// Sends sample leads to the webhook so you can see the whole workflow run.
// Usage: npm run test-leads   (with the server running)
const URL = process.env.WEBHOOK_URL || "http://localhost:3002/webhook/lead";

const samples = [
  { name: "Maria Santos", email: "maria@example.com", company: "Bright Tutorials", message: "Hi! We need catering for our office Christmas party on December 20, around 40 pax. Budget is about ₱25,000. Can you send a package?" },
  { name: "Joel Ramos", email: "joel@example.com", message: "Do you have a menu with prices? Thinking of ordering for a small get-together." },
  { name: "Liza Cruz", email: "liza@example.com", message: "Love your coffee! Just wanted to say the new branch is great." },
  { name: "Rank Boost Agency", email: "seo@example.net", message: "We offer guaranteed ranking and 10,000 backlinks for your website. Click here to get started!" },
  { name: "Paolo Reyes", email: "paolo@example.com", message: "Hello, I'd like to apply for the barista position. I have 2 years of experience. Attaching my resume." },
  { name: "Bot", email: "bot@example.com", message: "This should be dropped silently.", website: "http://spam.example" },
];

for (const lead of samples) {
  const res = await fetch(URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead) });
  console.log(res.status, lead.name, "→", (await res.json()).message ?? "");
}
console.log("\nOpen http://localhost:3002 to see the results.");
