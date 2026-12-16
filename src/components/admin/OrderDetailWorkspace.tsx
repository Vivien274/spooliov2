"use client";

import React, { useState } from "react";
import {
  Copy,
  Check,
  ExternalLink,
  Calendar,
  Store,
  Truck,
  Package,
  Printer,
  Mail,
  Archive,
  RefreshCw,
  Pencil,
  ChevronLeft,
  Star,
  MessageSquare,
  MoreHorizontal,
} from "lucide-react";
import { parseItemName, printOrderPackingSlip } from "@/lib/orderUtils";
import OrderItemOptionsViewer from "@/components/OrderItemOptionsViewer";
import SendcloudLabelPanel from "@/components/admin/SendcloudLabelPanel";

export interface WorkspaceOrderItem {
  name: string;
  quantity: number;
  price?: number | string;
  promoCode?: string;
  discountAmount?: number;
  slug?: string;
  image?: string;
  isPack?: boolean;
  packId?: string;
  packComponents?: {
    productId?: number;
    name: string;
    quantity: number;
    variant?: string | null;
  }[];
  item_notes?: string;
  _configUrl?: string;
  configUrl?: string;
}

export interface WorkspaceOrder {
  id: string;
  stripeSession?: string | null;
  email: string;
  customerName?: string | null;
  customerPhone?: string | null;
  shippingAddress?: string | null;
  items: WorkspaceOrderItem[];
  total: number;
  shippingCost: number;
  shippingMethod: string;
  status: string;
  trackingNumber?: string | null;
  relayDetails?: any;
  pickupSlotRequested?: string | null;
  pickupSlotConfirmed?: string | null;
  pickupStatus?: string | null;
  archived?: boolean;
  reviewRequestedAt?: string | null;
  createdAt: string;
}

interface TombolaInfo {
  totalTickets: number;
  cases: string[];
}

interface OrderDetailWorkspaceProps {
  order: WorkspaceOrder;
  tombolaInfo: TombolaInfo | null;
  billingAddress: string | null;
  loadingBillingAddress: boolean;
  statusChangeLoading: boolean;
  resyncingStripe: boolean;
  requestReviewLoading: boolean;
  resendingEmail: boolean;
  pickupLoading: boolean;
  proposingSlotValue: string;
  onProposingSlotChange: (val: string) => void;
  onConfirmPickupSlot: (orderId: string, slot: string) => void;
  onProposeAlternativeSlot: (orderId: string) => void;
  onSendPickupSlotsMessage: (orderId: string, email: string, message: string) => Promise<boolean>;
  onMarkPickupConfirmed: (orderId: string) => Promise<void>;
  onUpdateStatus: (orderId: string, nextStatus: string, trackingNumber?: string) => void;
  onToggleArchive: (orderId: string, currentlyArchived: boolean) => void;
  onRequestReview: (order: WorkspaceOrder) => void;
  onResendEmail: (orderId: string) => void;
  onOpenNoteModal: () => void;
  onResyncStripe: () => void;
  onSaveAddress: (orderId: string, newAddress: string) => Promise<boolean>;
  onLabelCreated: (info: { trackingNumber: string; markAsPacked: boolean }) => void;
  resolveItemProduct: (
    item: WorkspaceOrderItem,
    mainName: string
  ) => { url: string | null; image: string | null };
  formatPickupSlot: (slot?: string | null) => string;
  onBackMobile?: () => void;
}

const WORKFLOW_STEPS = [
  { id: "attente_impression", label: "À imprimer", short: "À imprimer" },
  { id: "impression", label: "Impression", short: "Impression" },
  { id: "emballe", label: "Emballée", short: "Emballée" },
  { id: "expedie", label: "Expédiée", short: "Expédiée" },
  { id: "livre", label: "Livrée", short: "Livrée" },
];

function getStepIndex(status: string): number {
  const idx = WORKFLOW_STEPS.findIndex((s) => s.id === status);
  return idx === -1 ? 0 : idx;
}

export default function OrderDetailWorkspace({
  order,
  tombolaInfo,
  billingAddress,
  loadingBillingAddress,
  statusChangeLoading,
  resyncingStripe,
  requestReviewLoading,
  resendingEmail,
  pickupLoading,
  proposingSlotValue,
  onProposingSlotChange,
  onConfirmPickupSlot,
  onProposeAlternativeSlot,
  onSendPickupSlotsMessage,
  onMarkPickupConfirmed,
  onUpdateStatus,
  onToggleArchive,
  onRequestReview,
  onResendEmail,
  onOpenNoteModal,
  onResyncStripe,
  onSaveAddress,
  onLabelCreated,
  resolveItemProduct,
  formatPickupSlot,
  onBackMobile,
}: OrderDetailWorkspaceProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingAddress, setEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(order.shippingAddress || "");
  const [savingAddress, setSavingAddress] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showBilling, setShowBilling] = useState(false);
  const [pickupProposalText, setPickupProposalText] = useState("");
  const [sendingPickupProposal, setSendingPickupProposal] = useState(false);

  const firstName = (order.customerName || "").trim().split(/\s+/)[0] || "";
  const buildDefaultPickupMessage = () =>
    `Bonjour${firstName ? ` ${firstName}` : ""},\n\nVotre commande Spoolio (${order.id}) est prête pour le retrait à Comines (59560) !\nVoici plusieurs créneaux sur lesquels je suis disponible :\n- \n- \n\nDites-moi celui qui vous arrange le mieux (ou proposez-moi un autre moment) et je vous enverrai l'adresse exacte.\n\nÀ très vite !\nVivien — Spoolio`;

  React.useEffect(() => {
    setPickupProposalText(buildDefaultPickupMessage());
    setEditingAddress(false);
    setShowMoreMenu(false);
    setShowBilling(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id]);

  const appendQuickSlot = (label: string) => {
    setPickupProposalText((prev) => {
      if (prev.includes("- \n")) {
        return prev.replace("- \n", `- ${label}\n`);
      }
      const marker = "\n\nDites-moi";
      if (prev.includes(marker)) {
        return prev.replace(marker, `\n- ${label}${marker}`);
      }
      return `${prev.trimEnd()}\n- ${label}`;
    });
  };

  const quickSlotSuggestions = (() => {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const dayAfter = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
    const fmt = (d: Date) =>
      d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" });
    return [
      `Aujourd'hui 17h30–19h30`,
      `${fmt(tomorrow)} 10h–12h`,
      `${fmt(tomorrow)} 17h30–19h30`,
      `${fmt(dayAfter)} 17h30–19h30`,
    ];
  })();

  const handleCopy = (key: string, text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  const isShippingLineItem = (name?: string) =>
    String(name || "").toLowerCase().trim().startsWith("frais de livraison");

  const productItems = (order.items || []).filter((it) => !isShippingLineItem(it.name));
  const totalProductQty = productItems.reduce((acc, it) => acc + (it.quantity || 1), 0);

  let shippingFromItems: number | null = null;
  const itemsSubtotal = (order.items || []).reduce((acc, item) => {
    const price = item.price ? parseFloat(String(item.price)) : 0;
    const lineTotal = price * (item.quantity || 1);
    if (isShippingLineItem(item.name)) {
      shippingFromItems = (shippingFromItems ?? 0) + lineTotal;
      return acc;
    }
    return acc + lineTotal;
  }, 0);

  const effectiveShipping =
    shippingFromItems !== null ? shippingFromItems : order.shippingCost || 0;
  const expectedTotal = itemsSubtotal + effectiveShipping;
  const discountDiff = expectedTotal - order.total;
  const hasDiscount = discountDiff > 0.05;
  const promoCodeUsed = (order.items || []).find((it) => Boolean(it.promoCode))?.promoCode;

  const activeStepIdx = getStepIndex(order.status);

  const shippingBadge =
    order.shippingMethod === "pickup"
      ? {
          icon: Store,
          text: "Retrait Atelier — Comines",
          cls: "bg-emerald-50 text-emerald-950 border-emerald-300",
          iconCls: "bg-emerald-600 text-white",
        }
      : order.shippingMethod === "relay"
      ? {
          icon: Package,
          text: "Point Relais — Mondial Relay",
          cls: "bg-blue-50 text-blue-950 border-blue-300",
          iconCls: "bg-blue-600 text-white",
        }
      : order.shippingMethod === "denmark"
      ? {
          icon: Truck,
          text: "International — Danemark 🇩🇰",
          cls: "bg-rose-50 text-rose-950 border-rose-300",
          iconCls: "bg-rose-600 text-white",
        }
      : {
          icon: Truck,
          text: "Colissimo Domicile",
          cls: "bg-orange-50 text-orange-950 border-orange-300",
          iconCls: "bg-[#ff4f00] text-white",
        };

  const ShippingIcon = shippingBadge.icon;

  const shippingBanner = (
    <div
      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border shadow-2xs ${shippingBadge.cls}`}
    >
      <div
        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${shippingBadge.iconCls}`}
      >
        <ShippingIcon className="w-4 h-4" />
      </div>
      <div className="min-w-0 leading-tight">
        <span className="block text-[10px] font-extrabold uppercase tracking-wider opacity-70">
          Mode de livraison
        </span>
        <span className="block text-sm font-black tracking-tight truncate">
          {shippingBadge.text}
        </span>
      </div>
    </div>
  );

  return (
    <div className="bg-white border border-[#E4E4E0] rounded-3xl shadow-2xs flex flex-col overflow-hidden">
      {/* 1. CLEAN TOP HEADER + INTERACTIVE WORKFLOW STEPPER */}
      <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-[#E4E4E0] bg-[#FAF9F6]/60 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            {onBackMobile && (
              <button
                type="button"
                onClick={onBackMobile}
                className="lg:hidden mt-0.5 w-8 h-8 rounded-xl bg-white border border-[#E4E4E0] flex items-center justify-center text-gray-700 hover:text-black cursor-pointer shrink-0"
                title="Retour à la liste"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black font-antonio tracking-wide text-gray-950 leading-none">
                  {order.id}
                </h2>
                {order.archived && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                    Archivée
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500 mt-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                <span>
                  {new Date(order.createdAt).toLocaleString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span className="text-gray-300">•</span>
                <span className="font-bold text-gray-800">
                  {order.total.toFixed(2).replace(".", ",")} €
                </span>
              </div>
            </div>
          </div>

          {/* Primary Compact Toolbar */}
          <div className="flex items-center gap-1.5 flex-wrap relative">
            <button
              type="button"
              onClick={() => printOrderPackingSlip(order)}
              className="h-8 px-3 rounded-xl bg-white hover:bg-gray-50 border border-[#E4E4E0] text-xs font-bold text-gray-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              title="Imprimer le bon de préparation"
            >
              <Printer className="w-3.5 h-3.5 text-[#ff4f00]" />
              <span className="hidden sm:inline">Bon</span>
            </button>

            <button
              type="button"
              onClick={() => onRequestReview(order)}
              disabled={requestReviewLoading}
              className={`h-8 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs ${
                order.reviewRequestedAt
                  ? "bg-purple-50 border-purple-200 text-purple-800"
                  : "bg-white hover:bg-amber-50 border-[#E4E4E0] text-gray-800"
              }`}
              title={
                order.reviewRequestedAt
                  ? "Avis déjà relancé"
                  : "Envoyer un e-mail de demande d'avis"
              }
            >
              <Star className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden sm:inline">
                {requestReviewLoading ? "..." : order.reviewRequestedAt ? "Relancé" : "Avis"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleArchive(order.id, Boolean(order.archived))}
              className={`h-8 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs ${
                order.archived
                  ? "bg-purple-50 border-purple-200 text-purple-800 hover:bg-purple-100"
                  : "bg-white hover:bg-gray-50 border-[#E4E4E0] text-gray-700"
              }`}
              title={order.archived ? "Désarchiver" : "Archiver"}
            >
              <Archive className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">
                {order.archived ? "Désarchiver" : "Archiver"}
              </span>
            </button>

            {/* Secondary overflow menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMoreMenu((prev) => !prev)}
                className="h-8 w-8 rounded-xl bg-white hover:bg-gray-50 border border-[#E4E4E0] text-gray-600 hover:text-black flex items-center justify-center cursor-pointer shadow-2xs"
                title="Plus d'actions"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {showMoreMenu && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setShowMoreMenu(false)}
                  />
                  <div className="absolute right-0 mt-1.5 w-52 bg-white border border-[#E4E4E0] rounded-2xl shadow-lg py-1.5 z-30 text-xs font-semibold text-gray-800">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        onOpenNoteModal();
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                      <span>Envoyer un message au client</span>
                    </button>
                    <button
                      type="button"
                      disabled={resendingEmail}
                      onClick={() => {
                        setShowMoreMenu(false);
                        onResendEmail(order.id);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-gray-50 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Mail className="w-3.5 h-3.5 text-blue-600" />
                      <span>Renvoyer l&apos;e-mail de confirmation</span>
                    </button>
                    {order.stripeSession?.startsWith("cs_") && (
                      <button
                        type="button"
                        disabled={resyncingStripe}
                        onClick={() => {
                          setShowMoreMenu(false);
                          onResyncStripe();
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-gray-50 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 text-gray-600 ${
                            resyncingStripe ? "animate-spin" : ""
                          }`}
                        />
                        <span>Resynchroniser depuis Stripe</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Interactive 5-Step Workflow Stepper (Click any step to set status!) */}
        <div className="grid grid-cols-5 gap-1.5 bg-white border border-[#E4E4E0] rounded-2xl p-1.5">
          {WORKFLOW_STEPS.map((step, idx) => {
            const isCurrent = order.status === step.id;
            const isDone = idx < activeStepIdx;
            return (
              <button
                key={step.id}
                type="button"
                disabled={statusChangeLoading}
                onClick={() => onUpdateStatus(order.id, step.id)}
                className={`py-2 px-1.5 rounded-xl text-[11px] font-extrabold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 ${
                  isCurrent
                    ? "bg-[#ff4f00] text-white shadow-xs"
                    : isDone
                    ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                }`}
                title={`Passer la commande en « ${step.label} »`}
              >
                {isDone && <Check className="w-3 h-3 shrink-0" />}
                <span className="truncate">{step.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* BODY */}
      <div className="p-5 sm:p-6 space-y-6">
        {/* 2. ARTICLES À PRÉPARER (CLEAN, NO SHIPPING LINE CLUTTER) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-gray-500">
              À préparer ({totalProductQty} article{totalProductQty > 1 ? "s" : ""})
            </h3>
            <span className="text-[11px] font-mono font-semibold text-gray-400">
              {productItems.length} ligne{productItems.length > 1 ? "s" : ""}
            </span>
          </div>

          {tombolaInfo ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2.5">
              <div className="text-sm font-extrabold text-amber-950 flex items-center gap-2">
                <span>🎟️</span>
                <span>
                  {tombolaInfo.totalTickets} ticket{tombolaInfo.totalTickets > 1 ? "s" : ""} Tombola
                </span>
              </div>
              {tombolaInfo.cases.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tombolaInfo.cases.map((cNum, idx) => (
                    <span
                      key={idx}
                      className="bg-white border border-amber-300 text-amber-950 font-mono font-bold text-xs px-2.5 py-0.5 rounded-lg"
                    >
                      {cNum}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100 border border-[#E4E4E0] rounded-2xl overflow-hidden bg-white">
              {productItems.map((item, idx) => {
                const { mainName, options } = parseItemName(item.name);
                const isDonation = mainName.toLowerCase().includes("don de soutien");
                const isTombola =
                  mainName.toLowerCase().includes("tombola") ||
                  mainName.toLowerCase().includes("ticket");
                const isCustomClicker = Boolean(
                  item._configUrl ||
                    item.configUrl ||
                    item.name.includes("_configUrl:") ||
                    mainName.toLowerCase().includes("clicker mécanique sur-mesure")
                );
                const unitPrice = item.price ? parseFloat(String(item.price)) : null;
                const totalPrice = unitPrice !== null ? unitPrice * item.quantity : null;
                const { url: productUrl, image: productImage } = resolveItemProduct(
                  item,
                  mainName
                );

                return (
                  <div
                    key={idx}
                    className="p-3.5 sm:p-4 flex items-start justify-between gap-3.5 hover:bg-[#FAF9F6]/60 transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      {/* Crisp 56x56 Product Thumbnail */}
                      {productImage ? (
                        productUrl ? (
                          <a
                            href={productUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-14 h-14 rounded-xl overflow-hidden bg-[#FAF9F6] border border-[#E4E4E0] hover:border-[#ff4f00] transition-colors shrink-0 block"
                          >
                            <img
                              src={productImage}
                              alt={mainName}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          </a>
                        ) : (
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#FAF9F6] border border-[#E4E4E0] shrink-0">
                            <img
                              src={productImage}
                              alt={mainName}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          </div>
                        )
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-[#FAF9F6] border border-[#E4E4E0] shrink-0 flex items-center justify-center text-xl select-none">
                          {isDonation
                            ? "❤️"
                            : isTombola
                            ? "🎟️"
                            : isCustomClicker
                            ? "⌨️"
                            : "✨"}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center justify-center font-mono font-black text-xs px-2 py-0.5 rounded-lg bg-[#ff4f00]/10 text-[#ff4f00] border border-[#ff4f00]/25 shrink-0">
                            ×{item.quantity}
                          </span>
                          {productUrl ? (
                            <a
                              href={productUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-extrabold text-gray-950 hover:text-[#ff4f00] hover:underline inline-flex items-center gap-1 group"
                            >
                              <span>{mainName}</span>
                              <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#ff4f00] shrink-0" />
                            </a>
                          ) : (
                            <span className="text-sm font-extrabold text-gray-950">
                              {mainName}
                            </span>
                          )}
                          {isCustomClicker && productUrl && (
                            <a
                              href={productUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#ff4f00] text-white hover:bg-[#e64600]"
                            >
                              🎮 Config 3D ↗
                            </a>
                          )}
                        </div>

                        {item.item_notes && (
                          <div className="text-xs font-bold text-[#ff4f00] bg-orange-50 border border-orange-200 rounded-lg px-2.5 py-1 w-fit">
                            📝 {item.item_notes}
                          </div>
                        )}

                        {options.length > 0 && (
                          <OrderItemOptionsViewer options={options} isLight={true} />
                        )}

                        {Boolean(item.isPack || item.packComponents) &&
                          item.packComponents &&
                          item.packComponents.length > 0 && (
                            <div className="mt-2 p-3 rounded-xl bg-orange-50/70 border border-orange-200 space-y-1">
                              <div className="text-[10px] font-black uppercase tracking-wider text-orange-950">
                                📦 Contenu du pack
                              </div>
                              {item.packComponents.map((c, cIdx) => (
                                <label
                                  key={cIdx}
                                  className="flex items-center gap-2 text-xs text-gray-900 cursor-pointer select-none"
                                >
                                  <input
                                    type="checkbox"
                                    className="w-3.5 h-3.5 rounded border-gray-300 text-[#ff4f00] focus:ring-[#ff4f00]"
                                  />
                                  <span className="font-mono font-bold text-[#ff4f00]">
                                    ×{(c.quantity || 1) * item.quantity}
                                  </span>
                                  <span className="font-semibold">{c.name}</span>
                                  {c.variant && (
                                    <span className="text-[11px] text-gray-500">
                                      ({c.variant})
                                    </span>
                                  )}
                                </label>
                              ))}
                            </div>
                          )}
                      </div>
                    </div>

                    {totalPrice !== null && (
                      <div className="text-right shrink-0">
                        <div className="text-sm font-black font-mono text-gray-950">
                          {totalPrice.toFixed(2).replace(".", ",")} €
                        </div>
                        {item.quantity > 1 && unitPrice !== null && (
                          <div className="text-[10px] text-gray-400 font-mono">
                            {unitPrice.toFixed(2).replace(".", ",")} € / u
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Clean Financial Summary Footer */}
              <div className="px-4 py-3 bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3 flex-wrap text-gray-600">
                  <span>
                    Articles :{" "}
                    <strong className="text-gray-900 font-mono">
                      {itemsSubtotal.toFixed(2).replace(".", ",")} €
                    </strong>
                  </span>
                  <span className="text-gray-300">·</span>
                  <span>
                    Port :{" "}
                    <strong className="text-gray-900 font-mono">
                      {effectiveShipping === 0
                        ? "Offert"
                        : `${effectiveShipping.toFixed(2).replace(".", ",")} €`}
                    </strong>
                  </span>
                  {hasDiscount && (
                    <>
                      <span className="text-gray-300">·</span>
                      <span className="text-emerald-700 font-bold">
                        Remise {promoCodeUsed ? `(${promoCodeUsed})` : ""} : -
                        {discountDiff.toFixed(2).replace(".", ",")} €
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    Total payé
                  </span>
                  <span className="text-base font-black font-mono text-[#ff4f00]">
                    {order.total.toFixed(2).replace(".", ",")} €
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 3. EXPÉDITION & CLIENT — TWO CLEAN SIDE-BY-SIDE CARDS */}
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
          {/* LEFT CARD: CLIENT & ADRESSE (HUMAN-READABLE, ZERO COPY-BOX SPAM) */}
          <div className="bg-[#FAF9F6] border border-[#E4E4E0] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-gray-500">
                Client & Destination
              </h3>
              {order.shippingMethod !== "pickup" && !editingAddress && (
                <div className="flex items-center gap-1.5">
                  {order.shippingAddress && (
                    <button
                      type="button"
                      onClick={() => handleCopy("full_addr", order.shippingAddress || "")}
                      className="text-[11px] font-bold px-2 py-1 rounded-lg bg-white border border-[#E4E4E0] hover:border-gray-400 text-gray-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === "full_addr" ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-gray-400" />
                          <span>Copier</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAddressDraft(order.shippingAddress || "");
                      setEditingAddress(true);
                    }}
                    className="text-[11px] font-bold px-2 py-1 rounded-lg bg-white border border-[#E4E4E0] hover:border-gray-400 text-gray-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3 text-gray-400" />
                    <span>Modifier</span>
                  </button>
                </div>
              )}
            </div>

            {/* Client identity */}
            <div className="bg-white border border-[#E4E4E0] rounded-xl p-3.5 space-y-1">
              <div className="text-sm font-extrabold text-gray-950">
                {order.customerName || "Client Spoolio"}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <a
                  href={`mailto:${order.email}`}
                  className="text-gray-600 hover:text-[#ff4f00] font-mono truncate"
                >
                  {order.email}
                </a>
                {order.customerPhone && (
                  <a
                    href={`tel:${order.customerPhone}`}
                    className="text-gray-600 hover:text-[#ff4f00] font-mono font-semibold"
                  >
                    📞 {order.customerPhone}
                  </a>
                )}
              </div>
            </div>

            {/* Destination block */}
            {order.shippingMethod === "pickup" ? (
              <div className="bg-white border border-emerald-200 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-emerald-900">
                    📅 Retrait à Comines (59560)
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      order.pickupStatus === "confirmed"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : order.pickupStatus === "proposed"
                        ? "bg-blue-50 text-blue-800 border-blue-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    {order.pickupStatus === "confirmed"
                      ? "Créneau convenu ✓"
                      : order.pickupStatus === "proposed"
                      ? "Créneaux envoyés 📧"
                      : "À planifier"}
                  </span>
                </div>
                {(order.pickupSlotConfirmed || order.pickupSlotRequested) && (
                  <div className="text-xs text-gray-600">
                    Note créneau :{" "}
                    <strong className="text-gray-900">
                      {formatPickupSlot(order.pickupSlotConfirmed || order.pickupSlotRequested)}
                    </strong>
                  </div>
                )}
                {order.pickupStatus !== "confirmed" && (
                  <button
                    type="button"
                    disabled={pickupLoading}
                    onClick={() => onMarkPickupConfirmed(order.id)}
                    className="w-full py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {pickupLoading ? "..." : "✓ Marquer le rendez-vous comme convenu"}
                  </button>
                )}
              </div>
            ) : editingAddress ? (
              <div className="bg-white border border-[#ff4f00] rounded-xl p-3 space-y-2">
                <textarea
                  rows={4}
                  value={addressDraft}
                  onChange={(e) => setAddressDraft(e.target.value)}
                  className="w-full text-xs text-gray-900 bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:outline-none focus:border-[#ff4f00]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingAddress(false)}
                    className="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-xs font-bold cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={savingAddress}
                    onClick={async () => {
                      setSavingAddress(true);
                      const ok = await onSaveAddress(order.id, addressDraft);
                      setSavingAddress(false);
                      if (ok) setEditingAddress(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#ff4f00] text-white text-xs font-bold cursor-pointer"
                  >
                    {savingAddress ? "Enregistrement..." : "Enregistrer"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-[#E4E4E0] rounded-xl p-3.5 space-y-2.5">
                {order.shippingMethod === "relay" && order.relayDetails && (
                  <div className="pb-2.5 border-b border-gray-100">
                    <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 block mb-0.5">
                      🏪 Point Relais sélectionné
                    </span>
                    <div className="text-xs font-extrabold text-gray-950">
                      {order.relayDetails.name}
                    </div>
                    <div className="text-xs text-gray-600">{order.relayDetails.address}</div>
                  </div>
                )}

                {order.shippingAddress ? (
                  <div className="text-xs text-gray-800 whitespace-pre-line leading-relaxed select-all font-medium">
                    {order.shippingAddress}
                  </div>
                ) : (
                  <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2 font-semibold">
                    ⚠️ Adresse non renseignée
                  </div>
                )}

                {/* Collapsible billing address for relay orders */}
                {order.shippingMethod === "relay" && (billingAddress || loadingBillingAddress) && (
                  <div className="pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setShowBilling((prev) => !prev)}
                      className="text-[11px] font-bold text-gray-500 hover:text-gray-900 cursor-pointer"
                    >
                      {showBilling ? "▾ Masquer l'adresse client" : "▸ Voir l'adresse de facturation client"}
                    </button>
                    {showBilling && (
                      <div className="mt-1.5 text-xs text-gray-600 whitespace-pre-line bg-gray-50 rounded-lg p-2.5 border border-gray-200/70">
                        {loadingBillingAddress ? "Chargement depuis Stripe…" : billingAddress}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Tracking link strip */}
            {order.trackingNumber && (
              <div className="bg-white border border-emerald-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 block">
                    Suivi colis
                  </span>
                  <span className="font-mono text-xs font-bold text-gray-950 select-all">
                    {order.trackingNumber}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy("track", order.trackingNumber || "")}
                    className="px-2 py-1 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 text-[11px] font-bold text-gray-700 cursor-pointer"
                  >
                    {copiedKey === "track" ? "Copié !" : "Copier"}
                  </button>
                  <a
                    href={
                      order.shippingMethod === "relay"
                        ? `https://www.mondialrelay.fr/suivi-de-colis?numeroColis=${order.trackingNumber}`
                        : `https://www.laposte.fr/outils/suivre-un-envoi?code=${order.trackingNumber}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-extrabold text-emerald-800"
                  >
                    Suivre ↗
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT CARD: SENDCLOUD (SHIPPED) OR PICKUP SLOT PROPOSER (RETRAIT) */}
          {order.shippingMethod === "pickup" && !tombolaInfo ? (
            <div className="bg-[#FAF9F6] border border-[#E4E4E0] rounded-2xl p-4 space-y-3.5">
              {shippingBanner}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#ff4f00]" />
                  <span>Proposer des créneaux au client</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy("pickup_sms", pickupProposalText)}
                  className="text-[11px] font-bold px-2 py-1 rounded-lg bg-white border border-[#E4E4E0] hover:border-gray-400 text-gray-700 inline-flex items-center gap-1 cursor-pointer"
                  title="Copier le message pour l'envoyer par SMS"
                >
                  {copiedKey === "pickup_sms" ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Copié !</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-gray-400" />
                      <span>Copier (SMS)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Quick slot chips */}
              <div className="flex flex-wrap gap-1.5">
                {quickSlotSuggestions.map((slotLabel) => (
                  <button
                    key={slotLabel}
                    type="button"
                    onClick={() => appendQuickSlot(slotLabel)}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-orange-50 border border-[#E4E4E0] hover:border-[#ff4f00]/40 text-[11px] font-bold text-gray-700 hover:text-[#ff4f00] transition-colors cursor-pointer"
                  >
                    + {slotLabel}
                  </button>
                ))}
              </div>

              <textarea
                rows={7}
                value={pickupProposalText}
                onChange={(e) => setPickupProposalText(e.target.value)}
                className="w-full bg-white border border-[#E4E4E0] focus:border-[#ff4f00] rounded-xl p-3 text-xs text-gray-900 leading-relaxed focus:outline-none font-sans"
              />

              <button
                type="button"
                disabled={sendingPickupProposal || !pickupProposalText.trim()}
                onClick={async () => {
                  setSendingPickupProposal(true);
                  await onSendPickupSlotsMessage(order.id, order.email, pickupProposalText.trim());
                  setSendingPickupProposal(false);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#ff4f00] hover:bg-[#e64600] disabled:opacity-50 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>
                  {sendingPickupProposal
                    ? "Envoi en cours…"
                    : "Envoyer les créneaux par e-mail"}
                </span>
              </button>
            </div>
          ) : order.shippingMethod !== "pickup" && !tombolaInfo ? (
            <div className="bg-[#FAF9F6] border border-[#E4E4E0] rounded-2xl p-4 space-y-3.5">
              {shippingBanner}
              <div className="[&>div]:mt-0 [&>div]:pt-0 [&>div]:border-t-0">
                <SendcloudLabelPanel
                  orderId={order.id}
                  shippingMethod={order.shippingMethod}
                  existingTrackingNumber={order.trackingNumber}
                  onLabelCreated={onLabelCreated}
                />
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
