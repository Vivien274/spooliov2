"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Euro,
  Package,
  Users,
  Truck,
  Tag,
  Palette,
  Award,
  Clock,
  Eye,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";
import { parseItemName } from "@/lib/orderUtils";

interface OrderItem {
  name: string;
  quantity: number;
  price?: number | string;
  promoCode?: string;
  discountAmount?: number;
  slug?: string;
  image?: string;
}

interface Order {
  id: string;
  email: string;
  customerName?: string;
  shippingAddress?: string | null;
  items: OrderItem[];
  total: number;
  shippingCost: number;
  shippingMethod: string;
  status: string;
  archived?: boolean;
  createdAt: string;
}

interface CatalogRef {
  id: number;
  name: string;
  slug: string;
  image: string | null;
  normName: string;
}

interface VisitsStats {
  liveActiveUsers?: number;
  todayVisits?: number;
  weekVisits?: number;
  monthVisits?: number;
  uniqueWeekIps?: number;
  topProducts?: { name: string; url?: string; slug?: string; count?: number; views?: number }[];
  dailyStats?: { label: string; count: number }[];
}

type PeriodKey = "7d" | "30d" | "90d" | "year" | "all";

const PERIODS: { key: PeriodKey; label: string; days?: number }[] = [
  { key: "7d", label: "7 jours", days: 7 },
  { key: "30d", label: "30 jours", days: 30 },
  { key: "90d", label: "90 jours", days: 90 },
  { key: "year", label: "Cette année" },
  { key: "all", label: "Tout" },
];

const WEEKDAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function normalizeName(str: string): string {
  return (str || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/["'«»“”‘’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isShippingItem(name?: string): boolean {
  return String(name || "").toLowerCase().trim().startsWith("frais de livraison");
}

function isDonationOrTombola(name?: string): boolean {
  const l = String(name || "").toLowerCase();
  return (
    l.includes("don de soutien") ||
    l.includes("arrondi solidaire") ||
    l.includes("café pour l'atelier") ||
    l.includes("tombola") ||
    l.includes("ticket")
  );
}

function formatEur(val: number): string {
  return `${val.toFixed(2).replace(".", ",")} €`;
}

function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) return current > 0 ? 100 : null;
  return Math.round(((current - previous) / previous) * 100);
}

export default function AdminStatsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [catalog, setCatalog] = useState<CatalogRef[]>([]);
  const [visits, setVisits] = useState<VisitsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodKey>("30d");
  const [chartMetric, setChartMetric] = useState<"revenue" | "orders">("revenue");
  const [topProductsSort, setTopProductsSort] = useState<"revenue" | "qty">("revenue");
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ordersRes, prodRes, visitsRes] = await Promise.all([
        fetch("/api/admin/orders"),
        fetch("/api/products?status=all&compact=true"),
        fetch("/api/admin/visits-stats").catch(() => null),
      ]);

      if (ordersRes.ok) {
        const oData = await ordersRes.json();
        setOrders(Array.isArray(oData.orders) ? oData.orders : []);
      }

      if (prodRes.ok) {
        const pData = await prodRes.json();
        const list = Array.isArray(pData) ? pData : pData.products || [];
        setCatalog(
          list
            .filter((p: any) => p && p.slug)
            .map((p: any) => ({
              id: p.id,
              name: p.name || "",
              slug: p.slug,
              image: p.images?.[0]?.src || null,
              normName: normalizeName(p.name || ""),
            }))
        );
      }

      if (visitsRes && visitsRes.ok) {
        const vData = await visitsRes.json();
        setVisits(vData || null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = "ADMIN | Statistiques";
    loadAll();
  }, []);

  // Compute current period & previous comparison period orders
  const { periodOrders, prevPeriodOrders, periodStart, periodEnd } = useMemo(() => {
    const now = new Date();
    const end = now.getTime();

    if (period === "all") {
      return {
        periodOrders: orders,
        prevPeriodOrders: [] as Order[],
        periodStart: orders.length
          ? Math.min(...orders.map((o) => new Date(o.createdAt).getTime()))
          : end - 30 * 86400000,
        periodEnd: end,
      };
    }

    let startMs: number;
    let prevStartMs: number;
    let prevEndMs: number;

    if (period === "year") {
      const yStart = new Date(now.getFullYear(), 0, 1).getTime();
      const prevYStart = new Date(now.getFullYear() - 1, 0, 1).getTime();
      const elapsed = end - yStart;
      startMs = yStart;
      prevStartMs = prevYStart;
      prevEndMs = prevYStart + elapsed;
    } else {
      const days = period === "7d" ? 7 : period === "30d" ? 30 : 90;
      const span = days * 24 * 60 * 60 * 1000;
      startMs = end - span;
      prevStartMs = startMs - span;
      prevEndMs = startMs;
    }

    const cur = orders.filter((o) => {
      const t = new Date(o.createdAt).getTime();
      return t >= startMs && t <= end;
    });
    const prev = orders.filter((o) => {
      const t = new Date(o.createdAt).getTime();
      return t >= prevStartMs && t < prevEndMs;
    });

    return {
      periodOrders: cur,
      prevPeriodOrders: prev,
      periodStart: startMs,
      periodEnd: end,
    };
  }, [orders, period]);

  // Core KPIs
  const kpis = useMemo(() => {
    const calc = (list: Order[]) => {
      const count = list.length;
      const revenue = list.reduce((a, o) => a + (o.total || 0), 0);
      const shipping = list.reduce((a, o) => a + (o.shippingCost || 0), 0);
      const netProducts = Math.max(0, revenue - shipping);
      let itemsCount = 0;
      let freeShippingOrders = 0;
      let shippableOrders = 0;
      const customerCounts = new Map<string, number>();

      for (const o of list) {
        const emailKey = (o.email || "").trim().toLowerCase();
        if (emailKey) {
          customerCounts.set(emailKey, (customerCounts.get(emailKey) || 0) + 1);
        }
        if (o.shippingMethod !== "pickup" && o.shippingMethod !== "tombola" && o.shippingMethod !== "don_soutien") {
          shippableOrders++;
          if ((o.shippingCost || 0) === 0) freeShippingOrders++;
        }
        for (const it of o.items || []) {
          if (!isShippingItem(it.name)) {
            itemsCount += it.quantity || 1;
          }
        }
      }

      const uniqueCustomers = customerCounts.size;
      const returningCustomers = Array.from(customerCounts.values()).filter((c) => c > 1).length;
      const aov = count > 0 ? revenue / count : 0;
      const avgItems = count > 0 ? itemsCount / count : 0;
      const repeatRate = uniqueCustomers > 0 ? Math.round((returningCustomers / uniqueCustomers) * 100) : 0;
      const freeShipRate = shippableOrders > 0 ? Math.round((freeShippingOrders / shippableOrders) * 100) : 0;

      return {
        count,
        revenue,
        shipping,
        netProducts,
        itemsCount,
        aov,
        avgItems,
        uniqueCustomers,
        returningCustomers,
        repeatRate,
        freeShipRate,
      };
    };

    const cur = calc(periodOrders);
    const prev = calc(prevPeriodOrders);

    // Lifetime returning rate across all orders for customers in current period
    const globalEmailCount = new Map<string, number>();
    orders.forEach((o) => {
      const k = (o.email || "").trim().toLowerCase();
      if (k) globalEmailCount.set(k, (globalEmailCount.get(k) || 0) + 1);
    });
    const periodUniqueEmails = new Set(
      periodOrders.map((o) => (o.email || "").trim().toLowerCase()).filter(Boolean)
    );
    let lifetimeReturningInPeriod = 0;
    periodUniqueEmails.forEach((em) => {
      if ((globalEmailCount.get(em) || 0) > 1) lifetimeReturningInPeriod++;
    });
    const lifetimeRepeatRate =
      periodUniqueEmails.size > 0
        ? Math.round((lifetimeReturningInPeriod / periodUniqueEmails.size) * 100)
        : 0;

    return {
      cur: { ...cur, lifetimeRepeatRate, lifetimeReturningInPeriod },
      prev,
      revDelta: period === "all" ? null : pctChange(cur.revenue, prev.revenue),
      ordersDelta: period === "all" ? null : pctChange(cur.count, prev.count),
      aovDelta: period === "all" ? null : pctChange(cur.aov, prev.aov),
      itemsDelta: period === "all" ? null : pctChange(cur.itemsCount, prev.itemsCount),
    };
  }, [periodOrders, prevPeriodOrders, orders, period]);

  // Time series buckets for chart
  const chartBuckets = useMemo(() => {
    const buckets: { key: string; label: string; revenue: number; orders: number }[] = [];
    const now = new Date();

    if (period === "7d" || period === "30d") {
      const days = period === "7d" ? 7 : 30;
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;
        const label = d.toLocaleDateString("fr-FR", {
          day: "numeric",
          month: days === 7 ? "short" : "numeric",
        });
        buckets.push({ key, label, revenue: 0, orders: 0 });
      }
      const map = new Map(buckets.map((b) => [b.key, b]));
      for (const o of periodOrders) {
        const d = new Date(o.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;
        const b = map.get(key);
        if (b) {
          b.revenue += o.total || 0;
          b.orders += 1;
        }
      }
      return buckets;
    }

    if (period === "90d") {
      // Weekly buckets (13 weeks)
      for (let i = 12; i >= 0; i--) {
        const start = new Date(now.getTime() - (i + 1) * 7 * 86400000);
        const end = new Date(now.getTime() - i * 7 * 86400000);
        const label = start.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
        const matching = periodOrders.filter((o) => {
          const t = new Date(o.createdAt).getTime();
          return t >= start.getTime() && t < end.getTime();
        });
        buckets.push({
          key: `w-${i}`,
          label,
          revenue: matching.reduce((a, o) => a + (o.total || 0), 0),
          orders: matching.length,
        });
      }
      return buckets;
    }

    // Monthly buckets ("year" or "all")
    const monthMap = new Map<string, { key: string; label: string; revenue: number; orders: number }>();
    if (period === "year") {
      for (let m = 0; m <= now.getMonth(); m++) {
        const d = new Date(now.getFullYear(), m, 1);
        const key = `${now.getFullYear()}-${String(m + 1).padStart(2, "0")}`;
        monthMap.set(key, {
          key,
          label: d.toLocaleDateString("fr-FR", { month: "short" }),
          revenue: 0,
          orders: 0,
        });
      }
    } else {
      const startD = new Date(periodStart);
      const cursor = new Date(startD.getFullYear(), startD.getMonth(), 1);
      const endMonth = new Date(periodEnd);
      while (
        cursor.getFullYear() < endMonth.getFullYear() ||
        (cursor.getFullYear() === endMonth.getFullYear() &&
          cursor.getMonth() <= endMonth.getMonth())
      ) {
        const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
        monthMap.set(key, {
          key,
          label: cursor.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }),
          revenue: 0,
          orders: 0,
        });
        cursor.setMonth(cursor.getMonth() + 1);
      }
    }

    for (const o of periodOrders) {
      const d = new Date(o.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const b = monthMap.get(key);
      if (b) {
        b.revenue += o.total || 0;
        b.orders += 1;
      }
    }

    return Array.from(monthMap.values());
  }, [periodOrders, period, periodStart, periodEnd]);

  // Top Products + Top Colors + Shipping Breakdown + Weekday/Hour + Top Customers + Promos
  const breakdowns = useMemo(() => {
    const productMap = new Map<
      string,
      { name: string; qty: number; revenue: number; image: string | null; slug: string | null }
    >();
    const colorMap = new Map<string, number>();
    const shippingMap = new Map<string, { label: string; count: number; revenue: number }>();
    const weekdayCounts = [0, 0, 0, 0, 0, 0, 0]; // Mon..Sun
    const weekdayRevenue = [0, 0, 0, 0, 0, 0, 0];
    const hourSlots = [
      { label: "Nuit (0h–7h)", count: 0 },
      { label: "Matin (7h–12h)", count: 0 },
      { label: "Midi (12h–14h)", count: 0 },
      { label: "Après-midi (14h–18h)", count: 0 },
      { label: "Soirée (18h–24h)", count: 0 },
    ];
    const customerMap = new Map<
      string,
      { name: string; email: string; orders: number; total: number; lastDate: string }
    >();
    const promoMap = new Map<string, { code: string; uses: number; totalDiscount: number }>();
    let ordersWithPromo = 0;
    let totalPromoDiscount = 0;

    for (const o of periodOrders) {
      // Weekday & hour
      const dt = new Date(o.createdAt);
      const jsDay = dt.getDay(); // 0=Sun..6=Sat
      const frIdx = jsDay === 0 ? 6 : jsDay - 1;
      weekdayCounts[frIdx]++;
      weekdayRevenue[frIdx] += o.total || 0;

      const hr = dt.getHours();
      if (hr < 7) hourSlots[0].count++;
      else if (hr < 12) hourSlots[1].count++;
      else if (hr < 14) hourSlots[2].count++;
      else if (hr < 18) hourSlots[3].count++;
      else hourSlots[4].count++;

      // Shipping method
      const mKey = o.shippingMethod || "home";
      const mLabel =
        mKey === "relay"
          ? "Point Relais (Mondial Relay)"
          : mKey === "pickup"
          ? "Retrait Atelier (Comines)"
          : mKey === "denmark"
          ? "International (Danemark)"
          : mKey === "tombola"
          ? "Tombola (Virtuel)"
          : mKey === "don_soutien"
          ? "Don de soutien"
          : "Colissimo Domicile";
      const sEntry = shippingMap.get(mKey) || { label: mLabel, count: 0, revenue: 0 };
      sEntry.count++;
      sEntry.revenue += o.total || 0;
      shippingMap.set(mKey, sEntry);

      // Customer LTV
      const em = (o.email || "").trim().toLowerCase();
      if (em) {
        const cEntry = customerMap.get(em) || {
          name: o.customerName || em,
          email: em,
          orders: 0,
          total: 0,
          lastDate: o.createdAt,
        };
        cEntry.orders++;
        cEntry.total += o.total || 0;
        if (o.customerName && cEntry.name === em) cEntry.name = o.customerName;
        if (new Date(o.createdAt) > new Date(cEntry.lastDate)) cEntry.lastDate = o.createdAt;
        customerMap.set(em, cEntry);
      }

      let orderPromoFound = false;

      // Items & Colors & Promos
      for (const it of o.items || []) {
        if (isShippingItem(it.name)) continue;

        if (it.promoCode && !orderPromoFound) {
          orderPromoFound = true;
          ordersWithPromo++;
          const codeKey = String(it.promoCode).toUpperCase().trim();
          const disc = Number(it.discountAmount) || 0;
          totalPromoDiscount += disc;
          const pEntry = promoMap.get(codeKey) || { code: codeKey, uses: 0, totalDiscount: 0 };
          pEntry.uses++;
          pEntry.totalDiscount += disc;
          promoMap.set(codeKey, pEntry);
        }

        const { mainName, options } = parseItemName(it.name);
        const qty = it.quantity || 1;
        const unitPrice = parseFloat(String(it.price || "0")) || 0;

        // Match product in catalog for image + canonical name
        if (!isDonationOrTombola(mainName)) {
          const norm = normalizeName(mainName);
          const matched =
            (it.slug ? catalog.find((c) => c.slug === it.slug) : null) ||
            catalog.find((c) => c.normName === norm) ||
            null;
          const pKey = matched?.slug || norm || mainName;
          const entry = productMap.get(pKey) || {
            name: matched?.name || mainName,
            qty: 0,
            revenue: 0,
            image: it.image || matched?.image || null,
            slug: matched?.slug || it.slug || null,
          };
          entry.qty += qty;
          entry.revenue += unitPrice * qty;
          productMap.set(pKey, entry);
        }

        // Extract filament colors from options
        for (const opt of options) {
          const colonIdx = opt.indexOf(":");
          if (colonIdx === -1) continue;
          const k = opt.substring(0, colonIdx).trim().toLowerCase();
          const v = opt.substring(colonIdx + 1).trim();
          if (
            v &&
            (k.includes("couleur") || k.includes("boîtier") || k.includes("boitier")) &&
            !k.includes("touche")
          ) {
            const cleanColor = v.replace(/\s+/g, " ").trim();
            colorMap.set(cleanColor, (colorMap.get(cleanColor) || 0) + qty);
          }
        }
      }
    }

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => (topProductsSort === "revenue" ? b.revenue - a.revenue : b.qty - a.qty))
      .slice(0, 10);

    const topColors = Array.from(colorMap.entries())
      .map(([color, qty]) => ({ color, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10);

    const shippingStats = Array.from(shippingMap.values()).sort((a, b) => b.count - a.count);

    const topCustomers = Array.from(customerMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    const topPromos = Array.from(promoMap.values()).sort((a, b) => b.uses - a.uses);

    return {
      topProducts,
      topColors,
      shippingStats,
      weekdayCounts,
      weekdayRevenue,
      hourSlots,
      topCustomers,
      topPromos,
      ordersWithPromo,
      totalPromoDiscount,
    };
  }, [periodOrders, catalog, topProductsSort]);

  const maxChartVal = Math.max(
    1,
    ...chartBuckets.map((b) => (chartMetric === "revenue" ? b.revenue : b.orders))
  );

  const avgChartVal =
    chartBuckets.length > 0
      ? chartBuckets.reduce(
          (a, b) => a + (chartMetric === "revenue" ? b.revenue : b.orders),
          0
        ) / chartBuckets.length
      : 0;

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 font-sans px-3 sm:px-6 lg:px-8 pb-12">
      {/* HEADER + PERIOD SWITCHER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <nav className="text-[10px] uppercase font-bold tracking-wider text-gray-400 mb-1">
            <Link href="/admin" className="hover:text-gray-900">
              Admin
            </Link>
            <span className="mx-2">&rarr;</span>
            <span className="text-gray-700">Statistiques</span>
          </nav>
          <h1 className="text-3xl font-black font-antonio uppercase tracking-tight text-gray-950">
            Statistiques &amp; Pilotage Atelier
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Chiffre d&apos;affaires, best-sellers, couleurs PLA les plus demandées, fidélité et habitudes d&apos;achat.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center bg-white border border-[#E4E4E0] rounded-2xl p-1 shadow-2xs">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  period === p.key
                    ? "bg-[#ff4f00] text-white shadow-xs"
                    : "text-gray-600 hover:text-gray-950"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={loadAll}
            className="h-9 w-9 rounded-xl bg-white hover:bg-gray-50 border border-[#E4E4E0] text-gray-700 flex items-center justify-center cursor-pointer shadow-2xs"
            title="Actualiser les données"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#ff4f00]" : ""}`} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-[#E4E4E0] rounded-3xl py-24 text-center text-xs font-bold uppercase tracking-widest text-gray-400 animate-pulse">
          Calcul des statistiques en cours…
        </div>
      ) : (
        <>
          {/* ROW 1: 6 CORE KPI CARDS WITH DELTA BADGES */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
            {[
              {
                label: "CA Encaissé",
                value: formatEur(kpis.cur.revenue),
                sub: `Dont ${formatEur(kpis.cur.netProducts)} produits`,
                delta: kpis.revDelta,
                icon: Euro,
                accent: "text-[#ff4f00] bg-orange-50 border-orange-200",
              },
              {
                label: "Commandes",
                value: String(kpis.cur.count),
                sub: `${kpis.cur.avgItems.toFixed(1).replace(".", ",")} articles / cmd`,
                delta: kpis.ordersDelta,
                icon: ShoppingBag,
                accent: "text-blue-700 bg-blue-50 border-blue-200",
              },
              {
                label: "Panier Moyen",
                value: formatEur(kpis.cur.aov),
                sub: "Frais de port inclus",
                delta: kpis.aovDelta,
                icon: TrendingUp,
                accent: "text-emerald-700 bg-emerald-50 border-emerald-200",
              },
              {
                label: "Articles Vendus",
                value: String(kpis.cur.itemsCount),
                sub: "Objets imprimés / expédiés",
                delta: kpis.itemsDelta,
                icon: Package,
                accent: "text-amber-700 bg-amber-50 border-amber-200",
              },
              {
                label: "Clients & Réachat",
                value: `${kpis.cur.uniqueCustomers}`,
                sub: `${kpis.cur.lifetimeRepeatRate}% clients récurrents (${kpis.cur.lifetimeReturningInPeriod})`,
                delta: null,
                icon: Users,
                accent: "text-purple-700 bg-purple-50 border-purple-200",
              },
              {
                label: "Port Encaissé",
                value: formatEur(kpis.cur.shipping),
                sub: `${kpis.cur.freeShipRate}% en port offert`,
                delta: null,
                icon: Truck,
                accent: "text-teal-700 bg-teal-50 border-teal-200",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-white border border-[#E4E4E0] rounded-2xl p-4 shadow-2xs flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                      {card.label}
                    </span>
                    <span className={`w-7 h-7 rounded-lg border flex items-center justify-center ${card.accent}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-2xl font-black font-antonio text-gray-950 leading-none">
                        {card.value}
                      </span>
                      {card.delta !== null && (
                        <span
                          className={`inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                            card.delta >= 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {card.delta >= 0 ? (
                            <TrendingUp className="w-2.5 h-2.5" />
                          ) : (
                            <TrendingDown className="w-2.5 h-2.5" />
                          )}
                          {card.delta >= 0 ? `+${card.delta}%` : `${card.delta}%`}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-gray-500 font-medium mt-1 truncate">
                      {card.sub}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ROW 2: REVENUE / ORDERS EVOLUTION BAR CHART */}
          <div className="bg-white border border-[#E4E4E0] rounded-3xl p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-gray-950">
                  Évolution des ventes
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Moyenne par période :{" "}
                  <strong className="text-gray-900 font-mono">
                    {chartMetric === "revenue"
                      ? formatEur(avgChartVal)
                      : `${avgChartVal.toFixed(1).replace(".", ",")} cmd`}
                  </strong>
                </p>
              </div>
              <div className="inline-flex bg-[#FAF9F6] border border-[#E4E4E0] rounded-xl p-0.5 w-fit">
                <button
                  type="button"
                  onClick={() => setChartMetric("revenue")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                    chartMetric === "revenue"
                      ? "bg-white text-gray-950 shadow-2xs border border-[#E4E4E0]"
                      : "text-gray-500 hover:text-gray-900"
                  }`}
                >
                  CA (€)
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("orders")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                    chartMetric === "orders"
                      ? "bg-white text-gray-950 shadow-2xs border border-[#E4E4E0]"
                      : "text-gray-500 hover:text-gray-900"
                  }`}
                >
                  Commandes
                </button>
              </div>
            </div>

            {chartBuckets.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-400">
                Aucune donnée sur cette période.
              </div>
            ) : (
              <div className="relative pt-8">
                {/* Hover Tooltip */}
                {hoveredBarIdx !== null && chartBuckets[hoveredBarIdx] && (
                  <div className="absolute top-0 right-0 bg-gray-950 text-white rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-3 shadow-md z-10">
                    <span className="text-gray-300">{chartBuckets[hoveredBarIdx].label}</span>
                    <span className="font-mono text-[#ff7a33]">
                      {formatEur(chartBuckets[hoveredBarIdx].revenue)}
                    </span>
                    <span className="text-gray-300 font-mono">
                      {chartBuckets[hoveredBarIdx].orders} cmd
                    </span>
                  </div>
                )}

                <div className="h-52 flex items-end gap-1.5 sm:gap-2 border-b border-gray-200 pb-2">
                  {chartBuckets.map((b, idx) => {
                    const val = chartMetric === "revenue" ? b.revenue : b.orders;
                    const heightPct = val > 0 ? Math.max(6, Math.round((val / maxChartVal) * 100)) : 2;
                    const isHovered = hoveredBarIdx === idx;
                    return (
                      <div
                        key={b.key}
                        onMouseEnter={() => setHoveredBarIdx(idx)}
                        onMouseLeave={() => setHoveredBarIdx(null)}
                        className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer min-w-0"
                      >
                        <div className="w-full h-full flex items-end justify-center">
                          <div
                            className={`w-full max-w-[38px] rounded-t-lg transition-all duration-200 ${
                              val === 0
                                ? "bg-gray-100"
                                : isHovered
                                ? "bg-gray-950"
                                : "bg-gradient-to-t from-[#ff4f00] to-[#ff7a33]"
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* X-axis labels */}
                <div className="flex items-center gap-1.5 sm:gap-2 pt-2">
                  {chartBuckets.map((b, idx) => {
                    const showLabel =
                      chartBuckets.length <= 14 ||
                      idx === 0 ||
                      idx === chartBuckets.length - 1 ||
                      idx % Math.ceil(chartBuckets.length / 8) === 0;
                    return (
                      <div
                        key={b.key}
                        className="flex-1 text-center text-[10px] font-semibold text-gray-400 truncate"
                      >
                        {showLabel ? b.label : ""}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* ROW 3: TOP PRODUCTS & TOP PLA FILAMENT COLORS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Top 10 Products */}
            <div className="lg:col-span-7 bg-white border border-[#E4E4E0] rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#ff4f00]" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-gray-950">
                    Top 10 Produits
                  </h2>
                </div>
                <div className="inline-flex bg-[#FAF9F6] border border-[#E4E4E0] rounded-xl p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setTopProductsSort("revenue")}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                      topProductsSort === "revenue"
                        ? "bg-white text-gray-950 shadow-2xs"
                        : "text-gray-500"
                    }`}
                  >
                    Par CA
                  </button>
                  <button
                    type="button"
                    onClick={() => setTopProductsSort("qty")}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                      topProductsSort === "qty"
                        ? "bg-white text-gray-950 shadow-2xs"
                        : "text-gray-500"
                    }`}
                  >
                    Par quantité
                  </button>
                </div>
              </div>

              {breakdowns.topProducts.length === 0 ? (
                <p className="text-xs text-gray-400 py-8 text-center">
                  Aucun produit vendu sur cette période.
                </p>
              ) : (
                <div className="space-y-3">
                  {breakdowns.topProducts.map((p, idx) => {
                    const maxVal =
                      topProductsSort === "revenue"
                        ? breakdowns.topProducts[0].revenue || 1
                        : breakdowns.topProducts[0].qty || 1;
                    const pct = Math.max(
                      6,
                      Math.round(
                        ((topProductsSort === "revenue" ? p.revenue : p.qty) / maxVal) * 100
                      )
                    );
                    return (
                      <div key={p.name + idx} className="flex items-center gap-3">
                        <span className="w-5 text-xs font-mono font-black text-gray-400 text-right shrink-0">
                          {idx + 1}
                        </span>
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-10 h-10 rounded-xl object-cover bg-[#FAF9F6] border border-[#E4E4E0] shrink-0"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-[#FAF9F6] border border-[#E4E4E0] shrink-0 flex items-center justify-center text-sm">
                            📦
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            {p.slug ? (
                              <a
                                href={`/product/${p.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-extrabold text-gray-900 hover:text-[#ff4f00] truncate inline-flex items-center gap-1"
                              >
                                <span className="truncate">{p.name}</span>
                                <ArrowUpRight className="w-3 h-3 text-gray-400 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-xs font-extrabold text-gray-900 truncate">
                                {p.name}
                              </span>
                            )}
                            <div className="flex items-center gap-2 shrink-0 font-mono text-xs">
                              <span className="text-gray-500 font-bold">{p.qty} u.</span>
                              <span className="font-black text-gray-950">{formatEur(p.revenue)}</span>
                            </div>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#ff4f00]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top PLA Colors (Workshop Stock Planning!) */}
            <div className="lg:col-span-5 bg-white border border-[#E4E4E0] rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#ff4f00]" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-gray-950">
                    Top Couleurs / Filaments PLA
                  </h2>
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Idéal pour anticiper tes réassorts de bobines.
                </p>
              </div>

              {breakdowns.topColors.length === 0 ? (
                <p className="text-xs text-gray-400 py-8 text-center">
                  Aucune option couleur sur cette période.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {breakdowns.topColors.map((c, idx) => {
                    const maxQty = breakdowns.topColors[0].qty || 1;
                    const pct = Math.max(8, Math.round((c.qty / maxQty) * 100));
                    return (
                      <div key={c.color} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-gray-800 truncate">
                            <span className="text-gray-400 font-mono mr-2">#{idx + 1}</span>
                            {c.color}
                          </span>
                          <span className="font-mono font-black text-gray-950 shrink-0">
                            {c.qty} pièce{c.qty > 1 ? "s" : ""}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#FAF9F6] border border-[#E4E4E0]/60 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gray-900"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ROW 4: SHIPPING MODES + SALES RHYTHM (DAY & HOUR) + TOP VIP CUSTOMERS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Shipping Breakdown */}
            <div className="bg-white border border-[#E4E4E0] rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#ff4f00]" />
                <h2 className="text-sm font-black uppercase tracking-wider text-gray-950">
                  Modes de livraison
                </h2>
              </div>
              <div className="space-y-3">
                {breakdowns.shippingStats.map((s) => {
                  const pct =
                    kpis.cur.count > 0 ? Math.round((s.count / kpis.cur.count) * 100) : 0;
                  return (
                    <div key={s.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-gray-800 truncate">{s.label}</span>
                        <span className="font-mono text-gray-600 shrink-0">
                          <strong className="text-gray-950">{s.count}</strong> ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-gray-400 font-mono">
                        CA associé : {formatEur(s.revenue)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Day of Week & Time of Day */}
            <div className="bg-white border border-[#E4E4E0] rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#ff4f00]" />
                <h2 className="text-sm font-black uppercase tracking-wider text-gray-950">
                  Jours &amp; Heures de pic
                </h2>
              </div>

              {/* Weekdays mini bar chart */}
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 block mb-2">
                  Commandes par jour de la semaine
                </span>
                <div className="grid grid-cols-7 gap-1.5 items-end h-24 pt-2">
                  {WEEKDAYS_FR.map((day, idx) => {
                    const maxDay = Math.max(1, ...breakdowns.weekdayCounts);
                    const val = breakdowns.weekdayCounts[idx];
                    const hPct = val > 0 ? Math.max(12, Math.round((val / maxDay) * 100)) : 4;
                    return (
                      <div key={day} className="flex flex-col items-center h-full justify-end gap-1">
                        <span className="text-[10px] font-mono font-bold text-gray-700">
                          {val > 0 ? val : ""}
                        </span>
                        <div className="w-full flex-1 flex items-end">
                          <div
                            className={`w-full rounded-t-md ${
                              val === maxDay && val > 0 ? "bg-[#ff4f00]" : "bg-gray-900/80"
                            }`}
                            style={{ height: `${hPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-gray-500">{day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Hour slots */}
              <div className="pt-2 border-t border-gray-100 space-y-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 block">
                  Moments de commande
                </span>
                {breakdowns.hourSlots.map((slot) => {
                  const pct =
                    kpis.cur.count > 0 ? Math.round((slot.count / kpis.cur.count) * 100) : 0;
                  return (
                    <div key={slot.label} className="flex items-center gap-2 text-[11px]">
                      <span className="w-32 text-gray-600 font-medium shrink-0">{slot.label}</span>
                      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#ff4f00] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-9 text-right font-mono font-bold text-gray-800">
                        {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Best Customers (VIP) */}
            <div className="bg-white border border-[#E4E4E0] rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#ff4f00]" />
                <h2 className="text-sm font-black uppercase tracking-wider text-gray-950">
                  Meilleurs clients
                </h2>
              </div>
              {breakdowns.topCustomers.length === 0 ? (
                <p className="text-xs text-gray-400 py-8 text-center">Aucun client sur cette période.</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {breakdowns.topCustomers.map((c, idx) => (
                    <div key={c.email} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-gray-950 truncate">
                          <span className="text-gray-400 font-mono mr-1.5">{idx + 1}.</span>
                          {c.name}
                        </div>
                        <div className="text-[10px] text-gray-500 font-mono truncate">
                          {c.orders} commande{c.orders > 1 ? "s" : ""} · {c.email}
                        </div>
                      </div>
                      <span className="text-xs font-black font-mono text-[#ff4f00] shrink-0">
                        {formatEur(c.total)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ROW 5: PROMO CODES + TRAFFIC & CONVERSION */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Promos */}
            <div className="bg-white border border-[#E4E4E0] rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#ff4f00]" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-gray-950">
                    Codes Promo &amp; Remises
                  </h2>
                </div>
                <span className="text-xs font-bold text-gray-500">
                  {kpis.cur.count > 0
                    ? `${Math.round((breakdowns.ordersWithPromo / kpis.cur.count) * 100)}% des commandes`
                    : "0%"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#FAF9F6] border border-[#E4E4E0] rounded-2xl p-3.5">
                  <div className="text-[10px] font-extrabold uppercase text-gray-500">
                    Commandes avec code
                  </div>
                  <div className="text-2xl font-black font-antonio text-gray-950 mt-0.5">
                    {breakdowns.ordersWithPromo}
                  </div>
                </div>
                <div className="bg-[#FAF9F6] border border-[#E4E4E0] rounded-2xl p-3.5">
                  <div className="text-[10px] font-extrabold uppercase text-gray-500">
                    Remises accordées
                  </div>
                  <div className="text-2xl font-black font-antonio text-emerald-700 mt-0.5">
                    {formatEur(breakdowns.totalPromoDiscount)}
                  </div>
                </div>
              </div>

              {breakdowns.topPromos.length > 0 ? (
                <div className="divide-y divide-gray-100">
                  {breakdowns.topPromos.slice(0, 6).map((pr) => (
                    <div key={pr.code} className="py-2 flex items-center justify-between text-xs">
                      <span className="font-mono font-black bg-emerald-50 border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-md">
                        {pr.code}
                      </span>
                      <span className="font-mono text-gray-700">
                        <strong>{pr.uses}×</strong> · -{formatEur(pr.totalDiscount)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400">Aucun code promo utilisé sur cette période.</p>
              )}
            </div>

            {/* Traffic & Most Viewed Products (30d) */}
            <div className="bg-white border border-[#E4E4E0] rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#ff4f00]" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-gray-950">
                    Trafic Site (30 derniers jours)
                  </h2>
                </div>
                {visits?.liveActiveUsers !== undefined && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-extrabold text-emerald-800">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {visits.liveActiveUsers} en ligne
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="bg-[#FAF9F6] border border-[#E4E4E0] rounded-2xl p-3">
                  <div className="text-[10px] font-extrabold uppercase text-gray-500">Aujourd&apos;hui</div>
                  <div className="text-xl font-black font-antonio text-gray-950 mt-0.5">
                    {visits?.todayVisits ?? "—"}
                  </div>
                </div>
                <div className="bg-[#FAF9F6] border border-[#E4E4E0] rounded-2xl p-3">
                  <div className="text-[10px] font-extrabold uppercase text-gray-500">7 jours</div>
                  <div className="text-xl font-black font-antonio text-gray-950 mt-0.5">
                    {visits?.weekVisits ?? "—"}
                  </div>
                </div>
                <div className="bg-[#FAF9F6] border border-[#E4E4E0] rounded-2xl p-3">
                  <div className="text-[10px] font-extrabold uppercase text-gray-500">30 jours</div>
                  <div className="text-xl font-black font-antonio text-gray-950 mt-0.5">
                    {visits?.monthVisits ?? "—"}
                  </div>
                </div>
              </div>

              {visits?.topProducts && visits.topProducts.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400 block">
                    Fiches produits les plus consultées (30j)
                  </span>
                  <div className="divide-y divide-gray-100">
                    {visits.topProducts.slice(0, 5).map((tp, idx) => {
                      const href = tp.url || (tp.slug ? `/product/${tp.slug}` : "#");
                      const viewCount = tp.count ?? tp.views ?? 0;
                      return (
                        <div key={`${href}-${idx}`} className="py-1.5 flex items-center justify-between gap-2 text-xs">
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-gray-800 hover:text-[#ff4f00] truncate"
                          >
                            {tp.name}
                          </a>
                          <span className="font-mono font-bold text-gray-500 shrink-0">
                            {viewCount} vues
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
