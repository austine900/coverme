/**
 * Demo campaign data.
 *
 * HONESTY RULES (see COVERME_PLAN.md):
 * - Every campaign here is a labelled DEMO. None is a real person or real money.
 * - Public surfaces show only: % of goal, donor count, milestones, days left.
 * - Individual donor amounts are NEVER shown anywhere in this app.
 * - The exact total raised is never shown publicly — only the percentage.
 *   (The goal itself is public, by design: goal + milestones are public,
 *   people and amounts are private.)
 */

export type Category = "Medical" | "School" | "Community" | "Emergency" | "Funeral";

export type MilestoneStatus = "planned" | "pending" | "locked";

export interface Milestone {
  title: string;
  /** Share of the goal this tranche represents, e.g. 40 = 40%. */
  sharePct: number;
  /** Cumulative % of goal that must be reached for this milestone. */
  thresholdPct: number;
  status: MilestoneStatus;
  detail: string;
  /** Demo proof hash shown as an example of proof-of-spend anchoring. */
  proofHash?: string;
}

export interface Campaign {
  id: string;
  onchainId: number;
  title: string;
  category: Category;
  beneficiary: string;
  location: string;
  organizer: string;
  story: string[];
  /** Public goal label (goal is public by design). */
  goalLabel: string;
  goalUsdt: number;
  /** Public progress: percentage only. Exact total stays encrypted. */
  percent: number;
  donorCount: number;
  daysLeft: number;
  payoutTo: string;
  payoutPolicy: string;
  milestones: Milestone[];
  /** Warm gradient stops for the campaign artwork (no fake photos). */
  art: { from: string; via: string; to: string; monogram: string };
  updates: { when: string; text: string }[];
  source?: "demo" | "local";
  organizerAddress?: string;
}

export const DEMO_CAMPAIGNS: Campaign[] = [
  {
    id: "funke-surgery",
    onchainId: 1,
    title: "Help Funke get her surgery",
    category: "Medical",
    beneficiary: "Funke A.",
    location: "Ibadan, Nigeria",
    organizer: "Her brother, Tunde",
    story: [
      "Funke needs a surgery deposit before the hospital will schedule her operation. Her family has covered what they can; the rest has to come from people who care about her — near and far.",
      "On CoverMe, her brother in London can give a large amount without the whole family knowing, and her coursemate can give a small amount without feeling small next to it. Nobody sees who gave what. Everybody can see the goal getting closer, and at the deadline the beneficiary is paid whatever was raised — goal met or not, no refunds, no approval gate. Milestones are the public spending plan.",
    ],
    goalLabel: "₦2,400,000",
    goalUsdt: 1600,
    percent: 72,
    donorCount: 214,
    daysLeft: 11,
    payoutTo: "Hospital account (direct-to-institution)",
    payoutPolicy: "Beneficiary is paid whatever is raised at the deadline, goal met or not. No donor refunds.",
    milestones: [
      {
        title: "Hospital deposit",
        sharePct: 40,
        thresholdPct: 40,
        status: "planned",
        detail: "Spending plan (display only): hospital deposit. Payout is not gated on milestones.",
        proofHash: "0xdemo…a41f",
      },
      {
        title: "Surgery + medication",
        sharePct: 40,
        thresholdPct: 80,
        status: "pending",
        detail: "Spending plan: surgery + medication, shown for transparency only.",
      },
      {
        title: "Discharge + recovery",
        sharePct: 20,
        thresholdPct: 100,
        status: "locked",
        detail: "Spending plan: discharge + recovery.",
      },
    ],
    art: { from: "#0b5d48", via: "#12805f", to: "#e8a33d", monogram: "F" },
    updates: [
      { when: "Demo update", text: "Campaign live immediately — no approval gate. Milestones show the spending plan." },
    ],
  },
  {
    id: "chiamaka-school",
    onchainId: 2,
    title: "Chiamaka's final-year school fees",
    category: "School",
    beneficiary: "Chiamaka O.",
    location: "Enugu, Nigeria",
    organizer: "Chiamaka herself",
    story: [
      "Chiamaka is one term away from graduating, but her fees are due before exams and her family's income has been stretched by a hard year.",
      "She did not want to post her family's finances to the whole internet to ask for help. Here, the school is paid directly, donors stay private, and progress is public proof — a percentage, not a list of names and amounts.",
    ],
    goalLabel: "₦850,000",
    goalUsdt: 570,
    percent: 46,
    donorCount: 98,
    daysLeft: 19,
    payoutTo: "School bursary account (direct-to-institution)",
    payoutPolicy: "Beneficiary is paid whatever is raised at the deadline, goal met or not. No donor refunds.",
    milestones: [
      {
        title: "Tuition instalment",
        sharePct: 60,
        thresholdPct: 60,
        status: "pending",
        detail: "Spending plan: tuition instalment (display only).",
      },
      {
        title: "Exam + project fees",
        sharePct: 40,
        thresholdPct: 100,
        status: "locked",
        detail: "Spending plan: exam + project fees.",
      },
    ],
    art: { from: "#7a4a12", via: "#c97e22", to: "#0e7a5f", monogram: "C" },
    updates: [
      { when: "Demo update", text: "Live immediately — no approval. Deadline payout whatever is raised." },
    ],
  },
  {
    id: "street-transformer",
    onchainId: 3,
    title: "A transformer for our street",
    category: "Community",
    beneficiary: "Oke-Ado residents' association",
    location: "Abeokuta, Nigeria",
    organizer: "Residents' association",
    story: [
      "Our street has shared one overloaded transformer for years. Every household contributes what it can — but on a public list, the landlord who gives a lot and the student who gives a little both end up exposed.",
      "CoverMe keeps every contribution private, shows the street one honest number — how close we are — and pays the beneficiary whatever is raised at the deadline; milestones show the spending plan.",
    ],
    goalLabel: "₦3,600,000",
    goalUsdt: 2400,
    percent: 31,
    donorCount: 167,
    daysLeft: 26,
    payoutTo: "Residents association / supplier at deadline payout",
    payoutPolicy: "Beneficiary is paid whatever is raised at the deadline, goal met or not. No donor refunds.",
    milestones: [
      {
        title: "Supplier deposit",
        sharePct: 50,
        thresholdPct: 50,
        status: "pending",
        detail: "Spending plan: supplier deposit (display only).",
      },
      {
        title: "Installation + energising",
        sharePct: 50,
        thresholdPct: 100,
        status: "locked",
        detail: "Spending plan: installation + energising.",
      },
    ],
    art: { from: "#173f35", via: "#0e7a5f", to: "#f2c063", monogram: "T" },
    updates: [
      { when: "Demo update", text: "Live immediately — no approval gate." },
    ],
  },
];

export function getCampaign(id: string): Campaign | undefined {
  return DEMO_CAMPAIGNS.find((c) => c.id === id);
}

export const CATEGORIES: ("All" | Category)[] = [
  "All",
  "Medical",
  "School",
  "Community",
  "Emergency",
  "Funeral",
];
