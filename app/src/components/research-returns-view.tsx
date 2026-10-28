"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import { formatPct } from "@/lib/format";

function formatWhen(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function ResearchReturnsView() {
  const [fromDate, setFromDate] = useState("");
  const returnsQuery = useQuery({
    queryKey: ["research-returns", fromDate],
    queryFn: () => api.getResearchReturns(fromDate || null),
  });
  const rows = returnsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <header className="space-y-2">
        <Link href="/research" className="text-sm text-stone-600 underline-offset-2 hover:underline">
          ← Research
        </Link>
        <h1 className="font-serif text-3xl text-stone-900">Research returns</h1>
        <p className="max-w-2xl text-sm text-stone-600">
          Every company saved in research, on one page. Returns use prices already in the platform.
        </p>
      </header>

      <label className="block max-w-xs text-sm text-stone-700">
        From this date
        <input
          type="date"
          className="mt-1 w-full border border-stone-300 bg-transparent px-3 py-2"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
        />
      </label>

      {returnsQuery.isLoading ? (
        <p className="text-sm text-stone-500">Loading…</p>
      ) : returnsQuery.isError ? (
        <p className="text-sm text-red-800">Could not load returns.</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-stone-600">No researched companies yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500">
                <th className="py-2 pr-4 font-medium">Company</th>
                <th className="py-2 pr-4 font-medium">Added</th>
                <th className="py-2 pr-4 font-medium">Since added</th>
                <th className="py-2 pr-4 font-medium">Last 12 months</th>
                <th className="py-2 font-medium">Since selected date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.security_id} className="border-b border-stone-100">
                  <td className="py-3 pr-4">
                    <Link
                      href={`/research/company/${encodeURIComponent(row.security_id)}`}
                      className="text-stone-900 underline-offset-2 hover:underline"
                    >
                      {row.name}
                    </Link>
                    <span className="block text-xs text-stone-500">
                      {[row.nse_symbol, row.bse_code].filter(Boolean).join(" · ")}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-stone-700">{formatWhen(row.added_on)}</td>
                  <td className="py-3 pr-4 tabular-nums">{formatPct(row.since_added_pct)}</td>
                  <td className="py-3 pr-4 tabular-nums">{formatPct(row.last_12m_pct)}</td>
                  <td className="py-3 tabular-nums">
                    {fromDate ? formatPct(row.since_selected_pct) : "Pick a date"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
