"use client";

import React, { useState, useEffect } from "react";
import { useLanguage } from "../LanguageContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleExclamation } from "@fortawesome/free-solid-svg-icons";

type SiteStats = {
  site: string;
  total: number;
  prodaja: number;
  oddaja: number;
  priceZero: number;
  noImage: number;
  noLocation: number;
  lastUpdated: string | null;
  avgPrice: number;
};

type HealthData = {
  totalListings: number;
  activeListings: number;
  expiredListings: number;
  sites: SiteStats[];
  lastFullRun: string | null;
  dataQuality: {
    withPrice: number;
    withImage: number;
    withLocation: number;
    total: number;
  };
};

function formatRelativeTime(dateStr: string | null, lang: "sl" | "en"): string {
  if (!dateStr) return lang === "sl" ? "Nikoli" : "Never";
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (lang === "sl") {
    if (diffMins < 1) return "Pravkar";
    if (diffMins < 60) return `${diffMins} min nazaj`;
    if (diffHours < 24) return `${diffHours} h nazaj`;
    return `${diffDays} dni nazaj`;
  }
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

function getHealthDot(
  total: number,
  priceZero: number,
  noImage: number
): string {
  if (total === 0) return "bg-ink3";
  const errorRate = (priceZero + noImage) / total;
  if (errorRate < 0.05) return "bg-moss";
  if (errorRate < 0.15) return "bg-accent-bright";
  return "bg-red-600 dark:bg-red-400";
}

function getHealthText(
  total: number,
  priceZero: number,
  noImage: number
): string {
  if (total === 0) return "text-ink3";
  const errorRate = (priceZero + noImage) / total;
  if (errorRate < 0.05) return "text-moss";
  if (errorRate < 0.15) return "text-accent";
  return "text-red-700 dark:text-red-400";
}

const SITE_DISPLAY_NAMES: Record<string, string> = {
  galea: "Galea",
  "si21-nepremicnine": "Si21",
  "siol-nepremicnine": "SiOL",
  ljubljananepremicnine: "Ljubljana",
  mestonepremicnin: "Mesto",
  "abc-nepremicnine": "ABC",
  "insa-nepremicnine": "INSA",
  simobilia: "Simobilia",
  solterra: "SolTerra",
  "ABC Nepremičnine": "ABC (old)",
};

export default function DashboardContent() {
  const { language } = useLanguage();
  const [data, setData] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    fetch("/api/scraper-health", { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok || !body || body.error) {
          throw new Error(body?.error || `HTTP ${res.status}`);
        }
        return body as HealthData;
      })
      .then((json) => {
        setData(json);
        setError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          setError(language === 'sl' ? 'Strežnik se ni odzval v 20 s.' : 'The server did not answer in 20 s.');
        } else {
          setError(err instanceof Error ? err.message : String(err));
        }
        setLoading(false);
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [reloadKey, language]);

  const t =
    language === "sl"
      ? {
          title: "Nadzorna plošča scraperjev",
          subtitle: "Pregled zdravja in podatkov scraperjev nepremičnin",
          lastRun: "Zadnji zagon",
          totalListings: "Vsi oglasi",
          activeListings: "Aktivni oglasi",
          expiredListings: "Potečeni oglasi",
          dataQuality: "Kakovost podatkov",
          sourceBreakdown: "Oglasi po viru",
          scraperHealth: "Stanje",
          withPrice: "S ceno",
          withImage: "S sliko",
          withLocation: "Z lokacijo",
          prodaja: "Prodaja",
          oddaja: "Oddaja",
          lastUpdated: "Nazadnje osveženo",
          noData: "Ni podatkov",
          site: "Vir",
          total: "Skupaj",
          avgPrice: "Povp. cena",
          priceErrors: "Cena = 0",
          missingImages: "Brez slike",
          missingLocation: "Brez lokacije",
          loading: "Nalagam podatke ...",
          errorTitle: "Napaka pri nalaganju",
          retry: "Poskusi znova",
        }
      : {
          title: "Scraper health dashboard",
          subtitle: "Overview of real estate scraper health and data",
          lastRun: "Last full run",
          totalListings: "Total listings",
          activeListings: "Active listings",
          expiredListings: "Expired listings",
          dataQuality: "Data quality",
          sourceBreakdown: "Listings by source",
          scraperHealth: "Status",
          withPrice: "With price",
          withImage: "With image",
          withLocation: "With location",
          prodaja: "Sale",
          oddaja: "Rent",
          lastUpdated: "Last updated",
          noData: "No data",
          site: "Source",
          total: "Total",
          avgPrice: "Avg price",
          priceErrors: "Price = 0",
          missingImages: "No image",
          missingLocation: "No location",
          loading: "Loading data ...",
          errorTitle: "Failed to load",
          retry: "Try again",
        };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-paper px-6">
        <p className="text-sm text-ink2">{t.loading}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-paper px-6">
        <div className="max-w-md text-center">
          <FontAwesomeIcon icon={faCircleExclamation} className="mx-auto mb-4 h-5 w-5 text-ink3" />
          <h2 className="mb-1 text-[18px] font-semibold text-ink">
            {t.errorTitle}
          </h2>
          <p className="break-words text-[13px] text-ink2">{error}</p>
          <button
            onClick={() => { setError(null); setLoading(true); setReloadKey((k) => k + 1); }}
            className="mt-4 cursor-pointer rounded-lg border border-line-strong px-4 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-raised"
          >
            {t.retry}
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const qualityPercent = (field: number) =>
    data.dataQuality.total > 0
      ? Math.round((field / data.dataQuality.total) * 100)
      : 0;

  const headerCell = "px-4 py-3 text-[12px] font-medium text-ink3";
  const numberCell = "px-4 py-4 text-right tabular-nums";

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="mx-auto max-w-[1400px] px-6 py-10 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-[28px] font-semibold tracking-[-0.015em] text-ink">
            {t.title}
          </h1>
          <p className="mt-1 text-sm text-ink2">
            {t.subtitle}
          </p>
        </div>

        {/* Top Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label={t.totalListings} value={data.totalListings.toLocaleString("sl-SI")} />
          <StatCard label={t.activeListings} value={data.activeListings.toLocaleString("sl-SI")} />
          <StatCard label={t.expiredListings} value={data.expiredListings.toLocaleString("sl-SI")} />
          <StatCard label={t.lastRun} value={formatRelativeTime(data.lastFullRun, language)} />
        </div>

        {/* Data Quality */}
        <div className="mb-6 rounded-[12px] border border-line bg-surface p-6">
          <h2 className="mb-5 text-[15px] font-medium text-ink">
            {t.dataQuality}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <QualityBar
              label={t.withPrice}
              count={data.dataQuality.withPrice}
              total={data.dataQuality.total}
              percent={qualityPercent(data.dataQuality.withPrice)}
            />
            <QualityBar
              label={t.withImage}
              count={data.dataQuality.withImage}
              total={data.dataQuality.total}
              percent={qualityPercent(data.dataQuality.withImage)}
            />
            <QualityBar
              label={t.withLocation}
              count={data.dataQuality.withLocation}
              total={data.dataQuality.total}
              percent={qualityPercent(data.dataQuality.withLocation)}
            />
          </div>
        </div>

        {/* Source Breakdown Table */}
        <div className="overflow-hidden rounded-[12px] border border-line bg-surface">
          <div className="border-b border-line p-6">
            <h2 className="text-[15px] font-medium text-ink">
              {t.sourceBreakdown}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={`${headerCell} text-left`}>
                    {t.scraperHealth}
                  </th>
                  <th className={`${headerCell} text-left`}>
                    {t.site}
                  </th>
                  <th className={`${headerCell} text-right`}>
                    {t.total}
                  </th>
                  <th className={`${headerCell} hidden text-right sm:table-cell`}>
                    {t.prodaja}
                  </th>
                  <th className={`${headerCell} hidden text-right sm:table-cell`}>
                    {t.oddaja}
                  </th>
                  <th className={`${headerCell} hidden text-right md:table-cell`}>
                    {t.avgPrice}
                  </th>
                  <th className={`${headerCell} hidden text-right md:table-cell`}>
                    {t.priceErrors}
                  </th>
                  <th className={`${headerCell} hidden text-right md:table-cell`}>
                    {t.missingImages}
                  </th>
                  <th className={`${headerCell} hidden text-right lg:table-cell`}>
                    {t.missingLocation}
                  </th>
                  <th className={`${headerCell} pr-6 text-right`}>
                    {t.lastUpdated}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.sites.map((site) => (
                  <tr
                    key={site.site}
                    className="border-b border-line transition-colors last:border-b-0 hover:bg-raised"
                  >
                    <td className="px-4 py-4 pl-6">
                      <div
                        className={`h-2 w-2 rounded-full ${getHealthDot(site.total, site.priceZero, site.noImage)}`}
                      />
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-medium text-ink">
                        {SITE_DISPLAY_NAMES[site.site] || site.site}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-ink3">
                        {site.site}
                      </div>
                    </td>
                    <td className={`${numberCell} font-medium text-ink`}>
                      {site.total.toLocaleString("sl-SI")}
                    </td>
                    <td className={`${numberCell} hidden text-ink2 sm:table-cell`}>
                      {site.prodaja.toLocaleString("sl-SI")}
                    </td>
                    <td className={`${numberCell} hidden text-ink2 sm:table-cell`}>
                      {site.oddaja.toLocaleString("sl-SI")}
                    </td>
                    <td className={`${numberCell} hidden text-ink2 md:table-cell`}>
                      {site.avgPrice > 0
                        ? `${site.avgPrice.toLocaleString("sl-SI")} €`
                        : "—"}
                    </td>
                    <td className={`${numberCell} hidden md:table-cell ${site.priceZero > 0 ? "font-medium text-accent" : "text-ink3"}`}>
                      {site.priceZero}
                    </td>
                    <td className={`${numberCell} hidden md:table-cell ${site.noImage > 0 ? "font-medium text-accent" : "text-ink3"}`}>
                      {site.noImage}
                    </td>
                    <td className={`${numberCell} hidden lg:table-cell ${site.noLocation > 0 ? "font-medium text-accent" : "text-ink3"}`}>
                      {site.noLocation}
                    </td>
                    <td className={`${numberCell} pr-6 text-[12px]`}>
                      <span className={getHealthText(site.total, site.priceZero, site.noImage)}>
                        {formatRelativeTime(site.lastUpdated, language)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.sites.length === 0 && (
            <div className="p-12 text-center text-[13px] text-ink3">
              {t.noData}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[12px] border border-line bg-surface p-5">
      <div className="text-[12px] text-ink2">
        {label}
      </div>
      <div className="mt-2 text-[28px] font-medium leading-none tracking-tight tabular-nums text-ink">
        {value}
      </div>
    </div>
  );
}

function QualityBar({
  label,
  count,
  total,
  percent,
}: {
  label: string;
  count: number;
  total: number;
  percent: number;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-medium text-ink2">
          {label}
        </span>
        <span className="text-[12px] tabular-nums text-ink3">
          {count.toLocaleString("sl-SI")} / {total.toLocaleString("sl-SI")} ({percent}%)
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-raised">
        <div
          className="h-full rounded-full bg-accent-bright"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
