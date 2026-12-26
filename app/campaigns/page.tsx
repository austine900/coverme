"use client";

import { Search, SearchX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, DEMO_CAMPAIGNS, type Category } from "@/lib/data";
import { CampaignCard } from "@/components/CampaignCard";
import { getAllLocalCampaigns, localCampaignToCampaign } from "@/lib/store";
import type { Campaign } from "@/lib/data";
import { Reveal } from "@/components/ui";

export default function CampaignsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | Category>("All");

  const [local, setLocal] = useState<Campaign[]>([]);
  useEffect(() => { setLocal(getAllLocalCampaigns().map(localCampaignToCampaign)); }, []);
  const all = useMemo(() => [...local, ...DEMO_CAMPAIGNS], [local]);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((c) => {
      if (category !== "All" && c.category !== category) return false;
      if (!q) return true;
      return [c.title, c.beneficiary, c.location, c.category]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [query, category, all]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <Reveal>
        <p className="text-sm font-bold uppercase tracking-widest text-emerald">Explore</p>
        <h1 className="mt-3 font-display text-5xl font-semibold leading-tight sm:text-6xl">
          Campaigns you can verify,
          <span className="block italic text-emerald-deep">donors you can&apos;t.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
          Every card shows progress, donor count and milestones — never amounts
          or a donor leaderboard. Campaigns you create are listed here publicly
          right away. In this build, created campaigns are stored in this
          browser (no backend yet), so they appear on this device; the three
          seeded examples are labelled demos.
        </p>
      </Reveal>

      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search campaigns, places, categories…"
            className="w-full rounded-full bg-cream py-3.5 pl-12 pr-5 ring-1 ring-line transition focus:ring-2 focus:ring-emerald"
            aria-label="Search campaigns"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
              className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
                category === cat
                  ? "bg-ink text-cream ring-ink"
                  : "bg-cream ring-line hover:bg-sand"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {results.length > 0 ? (
        <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {results.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.07} className="h-full">
              <CampaignCard campaign={c} />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="mt-14 rounded-[2rem] bg-cream px-6 py-16 text-center ring-1 ring-line" role="status">
          <SearchX className="mx-auto h-12 w-12 text-ink-soft" aria-hidden />
          <h2 className="mt-4 font-display text-3xl font-semibold">No campaigns match</h2>
          <p className="mx-auto mt-2 max-w-md text-ink-soft">
            Try a different search or category, or start a campaign — it will
            be listed here as soon as you publish it.
          </p>
          <button
            onClick={() => {
              setQuery("");
              setCategory("All");
            }}
            className="mt-6 rounded-full bg-emerald px-6 py-3 font-semibold text-cream transition hover:bg-emerald-deep"
          >
            Show all campaigns
          </button>
        </div>
      )}
    </div>
  );
}
