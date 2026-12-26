"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  EyeOff,
  FileLock2,
  FlaskConical,
  Plus,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useMemo, useState } from "react";
import { CATEGORIES, type Category } from "@/lib/data";
import { ProgressBar, Reveal } from "@/components/ui";
import { useWallet } from "@/lib/wallet";
import { saveLocalCampaign } from "@/lib/store";

interface MilestoneDraft {
  title: string;
  sharePct: number;
}

const STEP_LABELS = ["The need", "Goal & spending plan", "Beneficiary & payout", "Preview"];

export default function CreatePage() {
  const wallet = useWallet();
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("Medical");
  const [beneficiary, setBeneficiary] = useState("");
  const [location, setLocation] = useState("");
  const [story, setStory] = useState("");

  const [goalNgn, setGoalNgn] = useState("2400000");
  const [days, setDays] = useState("30");
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([
    { title: "First tranche (e.g. hospital deposit)", sharePct: 40 },
    { title: "Second tranche (e.g. treatment)", sharePct: 40 },
    { title: "Final tranche (e.g. discharge)", sharePct: 20 },
  ]);

  const [payout, setPayout] = useState<"institution" | "beneficiary">("institution");
  const [institution, setInstitution] = useState("");

  const shareTotal = useMemo(
    () => milestones.reduce((sum, m) => sum + (Number(m.sharePct) || 0), 0),
    [milestones],
  );
  const goalNum = Number(goalNgn) || 0;

  function validateStep(): string | null {
    if (step === 0) {
      if (title.trim().length < 8) return "Give the campaign a clear title (at least 8 characters).";
      if (!beneficiary.trim()) return "Who is this for? A first name is enough publicly.";
      if (story.trim().length < 40)
        return "Tell the story in at least a few sentences (40+ characters). Donors give to people, not forms.";
    }
    if (step === 1) {
      if (goalNum <= 0) return "Set a goal above zero.";
      if (milestones.some((m) => !m.title.trim())) return "Every milestone needs a title.";
      if (shareTotal !== 100)
        return `Milestone shares must add up to 100% — they're at ${shareTotal}% now.`;
    }
    if (step === 2) {
      if (payout === "institution" && !institution.trim())
        return "Name the institution that receives payout directly (hospital, school, supplier…).";
    }
    return null;
  }

  function next() {
    const problem = validateStep();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStep((s) => Math.min(3, s + 1));
  }

  const inputCls =
    "w-full rounded-2xl bg-paper px-4 py-3 ring-1 ring-line transition focus:ring-2 focus:ring-emerald";
  const labelCls = "mb-1.5 block text-sm font-semibold";

  if (submittedId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <BadgeCheck className="mx-auto h-16 w-16 text-emerald" aria-hidden />
        <h1 className="mt-5 font-display text-5xl font-semibold">Campaign live — no approval</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-ink-soft">
          Listed publicly on the campaigns page and saved under your
          connected wallet on your dashboard, where you can edit, share or
          delete it. Beneficiary is paid whatever is raised at the deadline,
          goal met or not. No donor refunds. In this build the campaign
          record is stored in this browser, so it is listed on this device
          until onchain listing is wired.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/campaign/${submittedId}`} className="rounded-full bg-emerald px-6 py-3 font-semibold text-cream transition hover:bg-emerald-deep">View my campaign</Link>
          <Link href="/campaigns" className="rounded-full bg-cream px-6 py-3 font-semibold ring-1 ring-line transition hover:bg-sand">See it listed publicly</Link>
          <Link href="/dashboard" className="rounded-full bg-cream px-6 py-3 font-semibold ring-1 ring-line transition hover:bg-sand">Open my dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-emerald">
          <FlaskConical className="h-4 w-4" aria-hidden /> Create · live immediately (local record)
        </p>
        <h1 className="mt-3 font-display text-5xl font-semibold leading-tight sm:text-6xl">
          Start a campaign that
          <span className="block italic text-emerald-deep">protects everyone in it.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
          Four short steps. Your documents stay private, your donors stay
          private, campaign live immediately, beneficiary paid whatever is raised at deadline.
        </p>
      </Reveal>

      {/* Stepper */}
      <ol className="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Progress">
        {STEP_LABELS.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`rounded-2xl px-4 py-3 text-sm font-semibold ring-1 transition ${
              i === step
                ? "bg-ink text-cream ring-ink"
                : i < step
                  ? "bg-mint text-emerald-deep ring-emerald/25"
                  : "bg-cream text-ink-soft ring-line"
            }`}
          >
            <span className="mr-2 font-display text-base">{i + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-[2rem] bg-cream p-6 ring-1 ring-line sm:p-8" aria-label={STEP_LABELS[step]}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: reduce ? 0 : 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: reduce ? 0 : -24 }}
              transition={{ duration: reduce ? 0 : 0.3 }}
            >
              {step === 0 && (
                <div className="space-y-5">
                  <h2 className="font-display text-3xl font-semibold">The need</h2>
                  <div>
                    <label htmlFor="title" className={labelCls}>Campaign title</label>
                    <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Help Funke get her surgery" className={inputCls} />
                  </div>
                  <div>
                    <span className={labelCls}>Category</span>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
                      {CATEGORIES.filter((c) => c !== "All").map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          role="radio"
                          aria-checked={category === cat}
                          onClick={() => setCategory(cat as Category)}
                          className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
                            category === cat ? "bg-emerald text-cream ring-emerald" : "bg-paper ring-line hover:bg-sand"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="beneficiary" className={labelCls}>Who is it for? (public)</label>
                      <input id="beneficiary" value={beneficiary} onChange={(e) => setBeneficiary(e.target.value)} placeholder="First name + initial is enough" className={inputCls} />
                    </div>
                    <div>
                      <label htmlFor="location" className={labelCls}>Location</label>
                      <input id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Ibadan, Nigeria" className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="story" className={labelCls}>The story</label>
                    <textarea id="story" value={story} onChange={(e) => setStory(e.target.value)} rows={5} placeholder="What happened, what's needed, and what the money unlocks. You never have to publish documents or a diagnosis to ask for help." className={inputCls} />
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-soft">
                      <EyeOff className="h-4 w-4 text-emerald" aria-hidden />
                      Only what you write here is public. No documents, no approval.
                    </p>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-5">
                  <h2 className="font-display text-3xl font-semibold">Goal &amp; spending plan</h2>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="goal" className={labelCls}>Goal (₦, public)</label>
                      <input id="goal" inputMode="numeric" value={goalNgn} onChange={(e) => setGoalNgn(e.target.value.replace(/[^0-9]/g, ""))} className={inputCls} />
                      <p className="mt-1.5 text-sm text-ink-soft">
                        ≈ {Math.round(goalNum / 1500).toLocaleString()} USDT at a rough estimate rate.
                      </p>
                    </div>
                    <div>
                      <label htmlFor="days" className={labelCls}>Deadline (days)</label>
                      <input id="days" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value.replace(/[^0-9]/g, ""))} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <span className={labelCls}>Milestones — public spending plan, display only (never a payout gate)</span>
                    <div className="space-y-3">
                      {milestones.map((m, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input
                            value={m.title}
                            onChange={(e) =>
                              setMilestones((prev) => prev.map((p, j) => (j === i ? { ...p, title: e.target.value } : p)))
                            }
                            className={`${inputCls} flex-1`}
                            aria-label={`Milestone ${i + 1} title`}
                          />
                          <div className="relative w-28 shrink-0">
                            <input
                              inputMode="numeric"
                              value={m.sharePct}
                              onChange={(e) =>
                                setMilestones((prev) =>
                                  prev.map((p, j) => (j === i ? { ...p, sharePct: Number(e.target.value.replace(/[^0-9]/g, "")) || 0 } : p)),
                                )
                              }
                              className={`${inputCls} pr-8 text-right`}
                              aria-label={`Milestone ${i + 1} share percent`}
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 font-bold text-ink-soft">%</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setMilestones((prev) => prev.filter((_, j) => j !== i))}
                            disabled={milestones.length <= 1}
                            className="shrink-0 rounded-full p-2.5 text-ink-soft ring-1 ring-line transition hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
                            aria-label={`Remove milestone ${i + 1}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setMilestones((prev) => [...prev, { title: "", sharePct: 0 }])}
                        className="inline-flex items-center gap-1.5 rounded-full bg-paper px-4 py-2 text-sm font-semibold ring-1 ring-line transition hover:bg-sand"
                      >
                        <Plus className="h-4 w-4" aria-hidden /> Add milestone
                      </button>
                      <p className={`text-sm font-bold ${shareTotal === 100 ? "text-emerald-deep" : "text-[#7a4a12]"}`} role="status">
                        Total: {shareTotal}% {shareTotal === 100 ? "— perfect" : "— must be 100%"}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <h2 className="font-display text-3xl font-semibold">Beneficiary &amp; payout</h2>
                  <div>
                    <span className={labelCls}>Who receives deadline payout?</span>
                    <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payout destination">
                      {(
                        [
                          ["institution", "Direct to institution", "Hospital / school / supplier account."],
                          ["beneficiary", "To the beneficiary", "Paid whatever is raised at deadline, goal met or not."],
                        ] as const
                      ).map(([value, label, desc]) => (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={payout === value}
                          onClick={() => setPayout(value)}
                          className={`rounded-3xl p-5 text-left ring-1 transition ${
                            payout === value ? "bg-mint ring-2 ring-emerald" : "bg-paper ring-line hover:bg-sand"
                          }`}
                        >
                          <Building2 className="h-6 w-6 text-emerald-deep" aria-hidden />
                          <span className="mt-2 block font-display text-lg font-semibold">{label}</span>
                          <span className="mt-1 block text-sm text-ink-soft">{desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  {payout === "institution" && (
                    <div>
                      <label htmlFor="institution" className={labelCls}>Institution name</label>
                      <input id="institution" value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="e.g. University College Hospital, Ibadan" className={inputCls} />
                    </div>
                  )}
                  <p className="rounded-2xl bg-paper p-4 text-sm leading-relaxed ring-1 ring-line">
                    <strong>No approval, no refunds.</strong> Campaign goes live
                    immediately. At deadline beneficiary receives whatever was
                    raised: launch split if Flap floor met, direct payout if not.
                  </p>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <h2 className="font-display text-3xl font-semibold">Preview &amp; privacy check</h2>
                  <div className="rounded-3xl bg-ink p-6 text-cream">
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-warm">
                      <FileLock2 className="h-4 w-4" aria-hidden /> Before you submit
                    </p>
                    <ul className="mt-4 space-y-2.5 leading-relaxed text-cream/90">
                      <li><strong className="text-cream">Public:</strong> title, story, goal, spending-plan milestones, % progress, donor count.</li>
                      <li><strong className="text-cream">Hidden:</strong> donor amounts &amp; identities in UI/events, exact total.</li>
                      <li><strong className="text-cream">Payout:</strong> deadline, to {payout === "institution" ? institution || "the institution" : "the beneficiary"}, whatever was raised. Milestones display only.</li>
                      <li><strong className="text-cream">If goal missed:</strong> beneficiary still paid all raised (launch if floor met, else direct). No donor refunds.</li>
                    </ul>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Publish = live immediately, no approval. Connect wallet so
                    campaign is saved under your address for your dashboard.
                    (Demo build: record stays in this browser.)
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {error && (
            <p role="alert" className="mt-6 flex gap-2 rounded-2xl bg-amber-soft/80 p-4 text-sm font-medium text-[#7a4a12]">
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              {error}
            </p>
          )}

          <div className="mt-8 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep((s) => Math.max(0, s - 1));
              }}
              disabled={step === 0}
              className="inline-flex items-center gap-2 rounded-full bg-paper px-5 py-3 font-semibold ring-1 ring-line transition hover:bg-sand disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden /> Back
            </button>
            {step < 3 ? (
              <button
                type="button"
                onClick={next}
                className="inline-flex items-center gap-2 rounded-full bg-emerald px-7 py-3 font-semibold text-cream shadow-lg shadow-emerald/25 transition hover:bg-emerald-deep"
              >
                Continue <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!wallet.address) { wallet.openWalletModal(); setError("Connect wallet first so campaign saves under your address."); return; }
                  const id = `local-${Date.now().toString(36)}`;
                  saveLocalCampaign({ id, title: title.trim(), category, beneficiary: beneficiary.trim(), goalLabel: `₦${goalNum.toLocaleString("en-NG")}`, goalNgn: goalNum, days: Number(days) || 30, organizerAddress: wallet.address, milestones, story: story.trim(), location: location.trim(), payoutTo: payout === "institution" ? institution.trim() : "Beneficiary at deadline payout", createdAt: new Date().toISOString() });
                  setSubmittedId(id);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-emerald px-7 py-3 font-semibold text-cream shadow-lg shadow-emerald/25 transition hover:bg-emerald-deep"
              >
                <BadgeCheck className="h-5 w-5" aria-hidden /> Publish live — no approval
              </button>
            )}
          </div>
        </section>

        {/* Live preview */}
        <aside className="lg:sticky lg:top-24" aria-label="Campaign preview">
          <p className="mb-3 text-sm font-bold uppercase tracking-widest text-ink-soft">
            What donors will see
          </p>
          <div className="overflow-hidden rounded-[1.75rem] bg-cream shadow-[0_20px_50px_-24px_rgb(22_33_28/0.4)] ring-1 ring-line">
            <div
              className="relative h-36"
              style={{ background: "linear-gradient(135deg,#0b5d48,#12805f 55%,#e8a33d)" }}
              aria-hidden
            >
              <span className="absolute -bottom-6 left-5 font-display text-8xl font-semibold leading-none text-cream/90">
                {(beneficiary.trim()[0] ?? "C").toUpperCase()}
              </span>
              <span className="absolute right-4 top-4 rounded-full bg-ink/35 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-cream">
                {category}
              </span>
            </div>
            <div className="p-6">
              <h3 className="font-display text-2xl font-semibold leading-snug">
                {title.trim() || "Your campaign title"}
              </h3>
              <p className="mt-1 text-sm text-ink-soft">
                {location.trim() || "Location"} · for {beneficiary.trim() || "beneficiary"}
              </p>
              <div className="mt-5 flex items-baseline justify-between">
                <span className="font-display text-3xl font-semibold text-emerald-deep">0%</span>
                <span className="text-sm text-ink-soft">
                  of ₦{goalNum.toLocaleString("en-NG")} goal · {days || "—"} days
                </span>
              </div>
              <div className="mt-2">
                <ProgressBar percent={0} />
              </div>
              <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
                {milestones.map((m, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span className="text-ink-soft">{m.title || `Milestone ${i + 1}`}</span>
                    <strong>{m.sharePct}%</strong>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-ink-soft">
                <EyeOff className="h-4 w-4 text-emerald" aria-hidden />
                Donor amounts and the exact total will never appear here.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
