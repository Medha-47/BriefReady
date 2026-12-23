export interface DemoPreset {
  id: string;
  label: string;
  description: string;
  mode: "rules_only" | "auto" | "simulate_hallucination";
  text: string;
  sampleReply?: string;
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "vague-founder",
    label: "Vague Startup Founder",
    description: "Classic ambiguous request with PII & vague words",
    mode: "rules_only",
    text: "Hi, we need a modern website built quickly before the annual conference. Contact me at client@acme.com or +91 98765 43210.",
    sampleReply: "I need five pages, a payment gateway and an admin dashboard.",
  },
  {
    id: "hallucination-test",
    label: "Stress Test: AI Hallucination",
    description: "Injects 2 fake unquoted claims so you can watch Proof Lock intercept them live",
    mode: "simulate_hallucination",
    text: "Build a modern website quickly.",
  },
  {
    id: "scope-creep",
    label: "Scope-Creeping E-Commerce",
    description: "Mixed priorities, payment & login requests, vague timeline",
    mode: "rules_only",
    text: "Need a sleek online store ASAP with login, checkout, payments, and a simple admin dashboard. Keep it cheap and make it pop like the last one. Reach me at founder@shop.in.",
    sampleReply: "Also add CSV export, blog, and custom filters. Deadline is Friday.",
  },
  {
    id: "clear-enterprise",
    label: "Clear Enterprise Brief",
    description: "High-clarity benchmark request with defined scope & milestones",
    mode: "rules_only",
    text: "Build a 5-page marketing website (Home, About, Pricing, Blog, Contact) for our SaaS customers to book demos. We will provide all copy, logo, and images by Friday. Hosting is on our Vercel account. Include 2 revision rounds before launch.",
  },
];