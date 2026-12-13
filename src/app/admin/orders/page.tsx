"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Check, ExternalLink, Calendar, Store, Truck, Package, LayoutGrid, List, Printer, BarChart3, RefreshCw, Link2, Plus, Search } from "lucide-react";
import { useAdminTheme } from "../AdminThemeContext";
import { useAdminFeedback } from "../AdminFeedbackContext";
import { getItemProductUrl, parseItemName, printOrderPackingSlip } from "@/lib/orderUtils";
import OrderItemOptionsViewer from "@/components/OrderItemOptionsViewer";
import ProductionColorBatcher from "@/components/ProductionColorBatcher";
import SendcloudLabelPanel from "@/components/admin/SendcloudLabelPanel";
import OrderDetailWorkspace from "@/components/admin/OrderDetailWorkspace";

const ADMIN_BLUE = "#2F3CD9";

interface ParsedShippingAddress {
  name: string;
  street: string;
  zip: string;
  city: string;
  country: string;
}

function parseShippingAddress(
  rawAddress?: string | null,
  fallbackName?: string | null
): ParsedShippingAddress {
  const result: ParsedShippingAddress = {
    name: fallbackName || "",
    street: "",
    zip: "",
    city: "",
    country: "France",
  };

  if (!rawAddress) return result;

  let lines = rawAddress
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return result;

  // Split any line containing "Street, Zip City"
  const expandedLines: string[] = [];
  lines.forEach((l) => {
    const commaZipMatch = l.match(/^(.+?),\s*(\d{4,5}\s+.+)$/);
    if (commaZipMatch) {
      expandedLines.push(commaZipMatch[1].trim());
      expandedLines.push(commaZipMatch[2].trim());
    } else {
      expandedLines.push(l);
    }
  });
  lines = expandedLines;

  // 1. Detect Country on last line if matching known countries
  const countryRegex =
    /^(FR|BE|CH|LU|FRANCE|BELGIQUE|BELGIUM|SUISSE|SWITZERLAND|LUXEMBOURG|ESPAGNE|SPAIN|ITALIE|ITALY|ALLEMAGNE|GERMANY|ROYAUME-UNI|UK)$/i;
  const remainingLines = [...lines];
  if (remainingLines.length > 1 && countryRegex.test(remainingLines[remainingLines.length - 1])) {
    const cLine = remainingLines.pop()!;
    result.country = /^(BE|BELGIQUE|BELGIUM)$/i.test(cLine) ? "Belgique" : cLine;
  }

  // 2. Detect Postal code + City line
  let zipCityIndex = -1;
  for (let i = remainingLines.length - 1; i >= 0; i--) {
    const line = remainingLines[i];
    const match = line.match(/(?:^|[^\d])(\d{4,5})(?:$|[^\d])/);
    if (match) {
      zipCityIndex = i;
      result.zip = match[1];
      const cleanedCity = line
        .replace(/(?:^|[^\d])\d{4,5}(?:$|[^\d])/, " ")
        .replace(/^[,\s-]+|[,\s-]+$/g, "")
        .trim();
      result.city = cleanedCity;
      break;
    }
  }

  if (zipCityIndex >= 0) {
    remainingLines.splice(zipCityIndex, 1);
  }

  // 3. Detect Name vs Street
  if (remainingLines.length > 0) {
    const firstLine = remainingLines[0];
    const streetKeywords =
      /\b(rue|avenue|av\.|bd|boulevard|chemin|allée|allee|impasse|route|place|square|quai|voie|clos|résidence|residence|bâtiment|batiment|apt|appartement)\b/i;
    const startsWithNumber = /^\d+[\s,a-z]/i.test(firstLine);

    if (
      (fallbackName && firstLine.toLowerCase().includes(fallbackName.toLowerCase())) ||
      (!streetKeywords.test(firstLine) && !startsWithNumber && remainingLines.length > 1)
    ) {
      result.name = firstLine;
      remainingLines.shift();
      result.street = remainingLines.join(", ");
    } else {
      if (fallbackName) result.name = fallbackName;
      result.street = remainingLines.join(", ");
    }
  }

  result.street = result.street.replace(/\s+/g, " ").trim();

  return result;
}

interface OrderItem {
  name: string;
  quantity: number;
  price?: string | number;
  slug?: string;
  promoCode?: string;
  discountAmount?: number;
}


interface Order {
  id: string;
  stripeSession?: string | null;
  customerName: string | null;
  customerPhone?: string | null;
  shippingAddress?: string | null;
  trackingNumber?: string | null;
  email: string;
  items: OrderItem[];
  shippingMethod: string;
  relayDetails: { name: string; address?: string; city?: string; zip?: string } | null;
  total: number;
  shippingCost: number;
  status: string;
  archived?: boolean;
  createdAt: string;
  pickupSlotRequested?: string | null;
  pickupSlotConfirmed?: string | null;
  pickupStatus?: string | null;
}

function getTombolaOrderDetails(order: Order) {
  if (!order.items || order.items.length === 0) return null;

  const isAllTombola = order.items.every((item) => {
    const lower = (item.name || "").toLowerCase();
    return lower.includes("tombola") || lower.includes("ticket");
  });

  if (!isAllTombola) return null;

  let totalTickets = 0;
  const casesSet = new Set<string>();

  order.items.forEach((item) => {
    const qty = item.quantity || 1;
    totalTickets += qty;

    const match = item.name ? item.name.match(/Case\s*#?\s*(\d+)/i) : null;
    if (match) {
      casesSet.add(`#${match[1]}`);
    } else {
      const { options } = parseItemName(item.name);
      options.forEach((opt) => {
        if (opt.toLowerCase().includes("case")) {
          const val = opt.split(":")[1]?.trim() || opt;
          const cleaned = val.replace(/^[^\d]*/, "");
          if (cleaned) casesSet.add(`#${cleaned}`);
        }
      });
    }
  });

  const cases = Array.from(casesSet).sort((a, b) => {
    const numA = parseInt(a.replace(/\D/g, ""), 10) || 0;
    const numB = parseInt(b.replace(/\D/g, ""), 10) || 0;
    return numA - numB;
  });

  return {
    totalTickets,
    cases,
  };
}

export default function AdminOrdersPage() {
  const { cls, theme } = useAdminTheme();
  const { toast, confirmDialog } = useAdminFeedback();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [statusChangeLoading, setStatusChangeLoading] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"active" | "archived" | "production">("active");
  const [showStats, setShowStats] = useState<boolean>(false);
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [storedLabelsMap, setStoredLabelsMap] = useState<Record<string, { labelUrlA6?: string; trackingUrl?: string }>>({});
  const [quickPrintingId, setQuickPrintingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");

  const refreshStoredLabels = () => {
    try {
      const raw = localStorage.getItem("spoolio_sendcloud_labels_v1");
      setStoredLabelsMap(raw ? JSON.parse(raw) : {});
    } catch {
      setStoredLabelsMap({});
    }
  };

  useEffect(() => {
    refreshStoredLabels();
  }, []);

  const handleQuickReprintMunbyn = async (orderId: string, labelUrlA6: string) => {
    setQuickPrintingId(orderId);
    try {
      const pdfRes = await fetch(labelUrlA6, { cache: "no-store" });
      if (!pdfRes.ok) throw new Error("PDF indisponible");
      const pdfBuf = await pdfRes.arrayBuffer();
      const printRes = await fetch(
        `http://127.0.0.1:9123/print?job=${encodeURIComponent(`Spoolio-${orderId}`)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/pdf" },
          body: pdfBuf,
        }
      );
      if (!printRes.ok) throw new Error("Pont MUNBYN indisponible");
    } catch {
      // Fallback: open 10x15 PDF in a new tab if local bridge is offline
      window.open(labelUrlA6, "_blank", "noopener,noreferrer");
    } finally {
      setQuickPrintingId(null);
    }
  };
  const [sortBy, setSortBy] = useState<"id" | "date" | "client" | "articles" | "shipping" | "total" | "status">("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const handleSort = (col: "id" | "date" | "client" | "articles" | "shipping" | "total" | "status") => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir(col === "date" || col === "total" || col === "articles" ? "desc" : "asc");
    }
  };
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [proposingSlots, setProposingSlots] = useState<Record<string, string>>({});
  const [pickupLoading, setPickupLoading] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);
  const [editingAddress, setEditingAddress] = useState<string | null>(null);
  const [editingAddressInput, setEditingAddressInput] = useState<string>("");
  const [savingAddressLoading, setSavingAddressLoading] = useState<boolean>(false);
  const [billingAddress, setBillingAddress] = useState<string | null>(null);
  const [loadingBillingAddress, setLoadingBillingAddress] = useState<boolean>(false);
  const [catalogProducts, setCatalogProducts] = useState<
    { id: number; name: string; slug: string; image: string | null; normName: string }[]
  >([]);

  const normalizeProductName = (str: string) =>
    (str || "")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#0?39;/g, "'")
      .replace(/&rsquo;|&lsquo;|&rdquo;|&ldquo;/g, "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/["'«»“”‘’]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

  useEffect(() => {
    let cancelled = false;
    fetch("/api/products?status=all&compact=true")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const list = Array.isArray(data) ? data : data.products || [];
        const mapped = list
          .filter((p: any) => p && p.slug)
          .map((p: any) => ({
            id: p.id,
            name: p.name || "",
            slug: p.slug,
            image: p.images?.[0]?.src || null,
            normName: normalizeProductName(p.name || ""),
          }));
        setCatalogProducts(mapped);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const resolveOrderItemProduct = (item: OrderItem, mainName: string) => {
    const fallbackUrl = getItemProductUrl(item);
    const isCustomClicker = Boolean(
      (item as any)._configUrl ||
      (item as any).configUrl ||
      item.name.includes("_configUrl:") ||
      mainName.toLowerCase().includes("clicker mécanique sur-mesure")
    );
    const lowerMain = mainName.toLowerCase();
    const isSpecialRoute =
      isCustomClicker ||
      lowerMain.includes("frais de livraison") ||
      lowerMain.includes("don de soutien") ||
      lowerMain.includes("arrondi solidaire") ||
      lowerMain.includes("tombola") ||
      lowerMain.includes("ticket") ||
      lowerMain.includes("calendrier de l'avent") ||
      lowerMain.includes("pochette surprise");

    let matched: { id: number; name: string; slug: string; image: string | null; normName: string } | null = null;

    if (!isSpecialRoute && catalogProducts.length > 0) {
      const itemSlug = (item as any).slug ? String((item as any).slug).trim() : "";
      if (itemSlug) {
        matched = catalogProducts.find((p) => p.slug === itemSlug) || null;
      }
      const normMain = normalizeProductName(mainName);
      if (!matched && normMain) {
        matched = catalogProducts.find((p) => p.normName === normMain) || null;
      }
      if (!matched && fallbackUrl?.startsWith("/product/")) {
        const guessedSlug = fallbackUrl.replace("/product/", "");
        matched = catalogProducts.find((p) => p.slug === guessedSlug) || null;
      }
      if (!matched && normMain.length >= 6) {
        const candidates = catalogProducts.filter(
          (p) =>
            p.normName.length >= 6 &&
            (normMain.includes(p.normName) || p.normName.includes(normMain))
        );
        if (candidates.length > 0) {
          candidates.sort((a, b) => b.normName.length - a.normName.length);
          matched = candidates[0];
        }
      }
    }

    const url = isCustomClicker
      ? fallbackUrl
      : matched
      ? `/product/${matched.slug}`
      : fallbackUrl;

    const image = (item as any).image || matched?.image || null;

    return { url, image, matched };
  };

  useEffect(() => {
    if (!selectedOrder) {
      setBillingAddress(null);
      return;
    }
    const storedBilling = (selectedOrder.relayDetails as { billingAddress?: string } | null)?.billingAddress;
    if (storedBilling) {
      setBillingAddress(storedBilling);
      return;
    }
    if (!selectedOrder.stripeSession || selectedOrder.stripeSession.startsWith("sim_") || selectedOrder.stripeSession.startsWith("manual_")) {
      setBillingAddress(null);
      return;
    }
    let cancelled = false;
    setLoadingBillingAddress(true);
    fetch(`/api/admin/orders/billing?sessionId=${encodeURIComponent(selectedOrder.stripeSession)}&customerName=${encodeURIComponent(selectedOrder.customerName || "")}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled) setBillingAddress(data?.billingAddress || null);
      })
      .catch(() => {
        if (!cancelled) setBillingAddress(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingBillingAddress(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedOrder]);
  const [showNoteModal, setShowNoteModal] = useState<boolean>(false);
  const [noteText, setNoteText] = useState<string>("");
  const [sendingNoteLoading, setSendingNoteLoading] = useState<boolean>(false);
  const [showCustomLinkModal, setShowCustomLinkModal] = useState<boolean>(false);
  const [customItemName, setCustomItemName] = useState<string>("");
  const [customItemPrice, setCustomItemPrice] = useState<string>("");
  const [customItemQty, setCustomItemQty] = useState<string>("1");
  const [customItemNote, setCustomItemNote] = useState<string>("");
  const [customLinkLoading, setCustomLinkLoading] = useState<boolean>(false);
  const [generatedCustomUrl, setGeneratedCustomUrl] = useState<string>("");
  const [customLinkError, setCustomLinkError] = useState<string | null>(null);
  const [customLinkCopied, setCustomLinkCopied] = useState<boolean>(false);

  const handleGenerateCustomLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomLinkLoading(true);
    setCustomLinkError(null);
    setGeneratedCustomUrl("");
    setCustomLinkCopied(false);
    try {
      const res = await fetch("/api/admin/custom-order-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: customItemName,
          price: customItemPrice,
          quantity: customItemQty,
          note: customItemNote,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Impossible de générer le lien.");
      }
      setGeneratedCustomUrl(data.url);
    } catch (err: any) {
      setCustomLinkError(err.message || "Erreur lors de la génération du lien.");
    } finally {
      setCustomLinkLoading(false);
    }
  };
  const [copiedFieldKey, setCopiedFieldKey] = useState<string | null>(null);
  const [resyncingStripe, setResyncingStripe] = useState<boolean>(false);

  const handleResyncStripeItems = async () => {
    if (!selectedOrder || !selectedOrder.stripeSession?.startsWith("cs_")) return;
    setResyncingStripe(true);
    try {
      const res = await fetch("/api/admin/orders/resync-stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: selectedOrder.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erreur lors de la resynchronisation Stripe.");
        return;
      }
      const updatedItems = data.items || [];
      setSelectedOrder((prev) => (prev ? { ...prev, items: updatedItems } : null));
      setOrders((prev) =>
        prev.map((o) => (o.id === selectedOrder.id ? { ...o, items: updatedItems } : o))
      );
      toast.success("Articles resynchronisés depuis Stripe.");
    } catch {
      toast.error("Erreur réseau lors de la resynchronisation Stripe.");
    } finally {
      setResyncingStripe(false);
    }
  };

  const handleCopyField = (key: string, text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedFieldKey(key);
    setTimeout(() => {
      setCopiedFieldKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleToggleArchive = async (orderId: string, currentArchived: boolean) => {
    const newArchived = !currentArchived;
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, archived: newArchived } : o));
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder(prev => prev ? { ...prev, archived: newArchived } : null);
    }

    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orderId, archived: newArchived }),
      });

      if (!res.ok) {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, archived: currentArchived } : o));
        toast.error("Échec de la mise à jour de l'archivage.");
      } else {
        toast.success(newArchived ? "Commande archivée." : "Commande désarchivée.");
      }
    } catch (e) {
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, archived: currentArchived } : o));
      toast.error("Erreur réseau lors de l'archivage.");
    }
  };

  const handleSendOrderNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !noteText.trim()) {
      toast.error("Veuillez saisir un message pour le client.");
      return;
    }

    setSendingNoteLoading(true);
    try {
      const res = await fetch("/api/admin/orders/send-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          note: noteText.trim(),
          targetEmail: selectedOrder.email
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || "Message envoyé au client !");
        setShowNoteModal(false);
        setNoteText("");
      } else {
        toast.error(data.error || "Erreur lors de l'envoi de la note.");
      }
    } catch (err) {
      toast.error("Erreur réseau lors de l'envoi de la note.");
    } finally {
      setSendingNoteLoading(false);
    }
  };

  const handleSaveOrderAddressDirect = async (orderId: string, newAddress: string): Promise<boolean> => {
    try {
      const updatedAddr = newAddress.trim() || null;
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: orderId,
          shippingAddress: updatedAddr,
        }),
      });
      if (res.ok) {
        setSelectedOrder((prev) => (prev && prev.id === orderId ? { ...prev, shippingAddress: updatedAddr } : prev));
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, shippingAddress: updatedAddr } : o)));
        toast.success("Adresse de livraison mise à jour.");
        return true;
      }
      toast.error("Échec de l'enregistrement de l'adresse.");
      return false;
    } catch {
      toast.error("Erreur réseau lors de la mise à jour de l'adresse.");
      return false;
    }
  };

  const handleSaveAddress = async () => {
    if (!selectedOrder) return;
    setSavingAddressLoading(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedOrder.id,
          shippingAddress: editingAddressInput.trim() || null
        })
      });
      if (res.ok) {
        const updatedAddr = editingAddressInput.trim() || null;
        setSelectedOrder(prev => prev ? { ...prev, shippingAddress: updatedAddr } : null);
        setOrders(prev => prev.map(o => o.id === selectedOrder.id ? { ...o, shippingAddress: updatedAddr } : o));
        setEditingAddress(null);
        toast.success("Adresse de livraison enregistrée !");
      } else {
        toast.error("Échec de l'enregistrement de l'adresse.");
      }
    } catch (e) {
      toast.error("Erreur réseau lors de la mise à jour de l'adresse.");
    } finally {
      setSavingAddressLoading(false);
    }
  };

  const handleResendEmail = async (orderId: string, email: string) => {
    setResendingEmail(orderId);
    try {
      const res = await fetch("/api/admin/orders/resend-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, targetEmail: email }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Email renvoyé avec succès !");
      } else {
        toast.error(data.error || "Erreur lors du renvoi de l'email.");
      }
    } catch (e) {
      toast.error("Erreur réseau lors de l'envoi.");
    } finally {
      setResendingEmail(null);
    }
  };

  const [requestReviewLoading, setRequestReviewLoading] = useState<string | null>(null);

  const handleRequestReview = async (order: Order) => {
    const confirmed = await confirmDialog({
      title: "Relancer pour un avis client ?",
      message: `Un e-mail d'invitation à laisser un avis (Google + Site) va être envoyé à ${order.customerName || "ce client"} (${order.email}).`,
      confirmLabel: "Envoyer l'e-mail",
      cancelLabel: "Annuler",
    });
    if (!confirmed) {
      return;
    }

    setRequestReviewLoading(order.id);
    try {
      const res = await fetch("/api/admin/orders/request-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          targetEmail: order.email,
          customerName: order.customerName,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || "Relance d'avis envoyée !");
        setOrders(prev => prev.map(o => o.id === order.id ? { ...o, reviewRequestedAt: data.reviewRequestedAt } as any : o));
        if (selectedOrder && selectedOrder.id === order.id) {
          setSelectedOrder(prev => prev ? { ...prev, reviewRequestedAt: data.reviewRequestedAt } as any : null);
        }
      } else {
        toast.error(data.error || "Erreur lors de l'envoi de la relance pour avis.");
      }
    } catch (err) {
      toast.error("Erreur réseau lors de la relance d'avis.");
    } finally {
      setRequestReviewLoading(null);
    }
  };

  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [createLoading, setCreateLoading] = useState<boolean>(false);
  const [newCustomerName, setNewCustomerName] = useState<string>("");
  const [newCustomerEmail, setNewCustomerEmail] = useState<string>("");
  const [newCustomerPhone, setNewCustomerPhone] = useState<string>("");
  const [newTombolaCases, setNewTombolaCases] = useState<string>("");
  const [newItemName, setNewItemName] = useState<string>("");
  const [newTotal, setNewTotal] = useState<string>("6.00");
  const [newSendEmail, setNewSendEmail] = useState<boolean>(true);

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerEmail.trim()) {
      toast.error("Veuillez saisir l'email du client.");
      return;
    }

    setCreateLoading(true);

    let itemName = newItemName.trim();
    if (!itemName) {
      if (newTombolaCases.trim()) {
        itemName = `Ticket Tombola Spoolio - Cases #${newTombolaCases.trim()}`;
      } else {
        itemName = "Achat Boutique Spoolio";
      }
    }

    const casesCount = newTombolaCases.split(/[\s,;]+/).filter(Boolean).length;
    const quantity = casesCount > 0 ? casesCount : 1;

    try {
      const res = await fetch("/api/admin/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: newCustomerName,
          customerEmail: newCustomerEmail,
          customerPhone: newCustomerPhone,
          items: [{ name: itemName, quantity, price: (parseFloat(newTotal) / (quantity || 1)).toFixed(2) }],
          total: parseFloat(newTotal) || 0,
          shippingMethod: "tombola",
          sendEmail: newSendEmail
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || "Commande créée !");
        setShowCreateModal(false);
        setNewCustomerName("");
        setNewCustomerEmail("");
        setNewCustomerPhone("");
        setNewTombolaCases("");
        setNewItemName("");
        setNewTotal("6.00");
        fetchOrders();
      } else {
        toast.error(data.error || "Erreur lors de la création.");
      }
    } catch (err) {
      toast.error("Erreur réseau lors de la création.");
    } finally {
      setCreateLoading(false);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/orders");
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      } else {
        const err = await res.json();
        setError(err.error || "Impossible de charger les commandes.");
      }
    } catch (e) {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportBoxtalCSV = () => {
    const shippableOrders = orders.filter(o => o.shippingMethod !== "pickup");
    if (shippableOrders.length === 0) {
      toast.info("Aucune commande à expédier à exporter.");
      return;
    }

    const headers = [
      "reference",
      "dest_name",
      "dest_address",
      "dest_address2",
      "dest_zipcode",
      "dest_city",
      "dest_country",
      "dest_email",
      "dest_phone",
      "weight",
      "value"
    ];

    const rows = shippableOrders.map(o => {
      const lines = (o.shippingAddress || "").split("\n").map(l => l.trim()).filter(Boolean);
      let name = o.customerName || "";
      let address1 = "";
      let address2 = "";
      let zipcode = "";
      let city = "";
      let country = "FR";

      if (lines.length > 0) {
        if (lines[0].toLowerCase().includes(name.split(" ")[0].toLowerCase()) || lines[0].toLowerCase().includes(name.split(" ").slice(-1)[0].toLowerCase())) {
          name = lines[0];
          address1 = lines[1] || "";
          const zipCityRow = lines.find(l => /^\d{5}/.test(l)) || lines[2] || "";
          const zipMatch = zipCityRow.match(/^(\d{5})/);
          if (zipMatch) {
            zipcode = zipMatch[1];
            city = zipCityRow.replace(zipcode, "").trim();
          } else {
            city = zipCityRow;
          }
          const remainingLines = lines.slice(2).filter(l => l !== zipCityRow && !/^(FR|BELGIQUE|BELGIUM|FRANCE)$/i.test(l));
          address2 = remainingLines.join(", ");
        } else {
          address1 = lines[0] || "";
          const zipCityRow = lines.find(l => /^\d{5}/.test(l)) || lines[1] || "";
          const zipMatch = zipCityRow.match(/^(\d{5})/);
          if (zipMatch) {
            zipcode = zipMatch[1];
            city = zipCityRow.replace(zipcode, "").trim();
          } else {
            city = zipCityRow;
          }
          const remainingLines = lines.slice(1).filter(l => l !== zipCityRow && !/^(FR|BELGIQUE|BELGIUM|FRANCE)$/i.test(l));
          address2 = remainingLines.join(", ");
        }

        const countryLine = lines.find(l => /^(FR|BELGIQUE|BELGIUM|FRANCE|BE)$/i.test(l));
        if (countryLine) {
          country = /^(BELGIQUE|BELGIUM|BE)$/i.test(countryLine) ? "BE" : "FR";
        }
      }

      return [
        o.id,
        name,
        address1,
        address2,
        zipcode,
        city,
        country,
        o.email,
        o.customerPhone || "",
        "0.25",
        o.total.toFixed(2)
      ];
    });

    const csvContent = [
      headers.join(";"),
      ...rows.map(r => r.map(val => {
        const cleaned = String(val || "").replace(/"/g, '""').replace(/;/g, ',');
        return `"${cleaned}"`;
      }).join(";"))
    ].join("\n");

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `spoolio_commandes_boxtal_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    if (selectedOrder) {
      const client = selectedOrder.customerName?.trim() || selectedOrder.email?.trim() || "";
      document.title = client
        ? `ADMIN | Commande #${selectedOrder.id} - ${client}`
        : `ADMIN | Commande #${selectedOrder.id}`;
    } else {
      document.title = "ADMIN | Commandes";
    }
  }, [selectedOrder]);

  const handleUpdateStatus = async (orderId: string, newStatus: string, trackingNumber?: string) => {
    setStatusChangeLoading(orderId);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orderId, status: newStatus, trackingNumber }),
      });
      if (res.ok) {
        setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus, trackingNumber: trackingNumber || o.trackingNumber } : o));
        setSelectedOrder(prev => prev && prev.id === orderId ? { ...prev, status: newStatus, trackingNumber: trackingNumber || prev.trackingNumber } : prev);
        toast.success("Statut mis à jour.");
      } else {
        const data = await res.json();
        toast.error(data.error || "Erreur de mise à jour.");
      }
    } catch (e) {
      toast.error("Erreur de connexion.");
    } finally {
      setStatusChangeLoading(null);
    }
  };

  const handleSendPickupSlotsMessage = async (
    orderId: string,
    email: string,
    message: string
  ): Promise<boolean> => {
    try {
      const res = await fetch("/api/admin/orders/send-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, note: message, targetEmail: email }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Erreur lors de l'envoi des créneaux.");
        return false;
      }

      // Mark pickupStatus as "proposed" in DB (best effort)
      await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orderId, pickupStatus: "proposed" }),
      }).catch(() => {});

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, pickupStatus: "proposed" } : o))
      );
      setSelectedOrder((prev) =>
        prev && prev.id === orderId ? { ...prev, pickupStatus: "proposed" } : prev
      );
      toast.success("Proposition de créneaux envoyée par e-mail !");
      return true;
    } catch {
      toast.error("Erreur réseau lors de l'envoi des créneaux.");
      return false;
    }
  };

  const handleMarkPickupConfirmed = async (orderId: string) => {
    setPickupLoading(orderId);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orderId, pickupStatus: "confirmed" }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, pickupStatus: "confirmed" } : o))
        );
        setSelectedOrder((prev) =>
          prev && prev.id === orderId ? { ...prev, pickupStatus: "confirmed" } : prev
        );
        toast.success("Rendez-vous de retrait marqué comme convenu !");
      } else {
        toast.error("Impossible de mettre à jour le statut de retrait.");
      }
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setPickupLoading(null);
    }
  };

  const handleConfirmPickupSlot = async (orderId: string, requestedSlot: string) => {
    setPickupLoading(orderId);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: orderId,
          pickupSlotConfirmed: requestedSlot,
          pickupStatus: "confirmed"
        }),
      });
      if (res.ok) {
        setOrders(orders.map(o => o.id === orderId ? { ...o, pickupSlotConfirmed: requestedSlot, pickupStatus: "confirmed" } : o));
        setSelectedOrder(prev => prev && prev.id === orderId ? { ...prev, pickupSlotConfirmed: requestedSlot, pickupStatus: "confirmed" } : prev);
        toast.success("Créneau de retrait validé !");
      } else {
        const data = await res.json();
        toast.error(data.error || "Erreur lors de la validation.");
      }
    } catch (e) {
      toast.error("Erreur réseau.");
    } finally {
      setPickupLoading(null);
    }
  };

  const handleProposeAlternativeSlot = async (orderId: string) => {
    const alternativeSlot = proposingSlots[orderId];
    if (!alternativeSlot) {
      toast.error("Veuillez d'abord sélectionner une date/heure alternative.");
      return;
    }
    setPickupLoading(orderId);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: orderId,
          pickupSlotConfirmed: alternativeSlot,
          pickupStatus: "proposed"
        }),
      });
      if (res.ok) {
        setOrders(orders.map(o => o.id === orderId ? { ...o, pickupSlotConfirmed: alternativeSlot, pickupStatus: "proposed" } : o));
        setSelectedOrder(prev => prev && prev.id === orderId ? { ...prev, pickupSlotConfirmed: alternativeSlot, pickupStatus: "proposed" } : prev);
        setProposingSlots(prev => {
          const updated = { ...prev };
          delete updated[orderId];
          return updated;
        });
        toast.success("Nouveau créneau proposé au client !");
      } else {
        const data = await res.json();
        toast.error(data.error || "Erreur lors de la proposition.");
      }
    } catch (e) {
      toast.error("Erreur réseau.");
    } finally {
      setPickupLoading(null);
    }
  };

  const formatPickupSlot = (slotStr: string | null | undefined) => {
    if (!slotStr) return "Non spécifié";
    const dateParsed = Date.parse(slotStr);
    if (!isNaN(dateParsed) && slotStr.includes("-") && slotStr.split("-").length > 2) {
      return new Date(slotStr).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
    }
    return slotStr;
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "attente_impression":
        return "À imprimer 🛠️";
      case "impression":
        return "Impression... ⏳";
      case "emballe":
        return "Emballé / Prêt 📦";
      case "expedie":
        return "Expédié 🚚";
      case "livre":
        return "Livré ✅";
      default:
        return status;
    }
  };

  const activeOrdersCount = orders.filter((o) => !o.archived).length;
  const archivedOrdersCount = orders.filter((o) => Boolean(o.archived)).length;

  // Filters & Sort
  const filteredOrders = orders
    .filter((o) => {
      const matchesTab = activeTab === "archived" ? Boolean(o.archived) : !o.archived;
      const matchesStatus = filterStatus === "all" || o.status === filterStatus;
      const searchString = `${o.customerName || ""} ${o.email} ${o.id}`.toLowerCase();
      const matchesSearch = searchString.includes(searchTerm.toLowerCase());
      return matchesTab && matchesStatus && matchesSearch;
    })
    .sort((a, b) => {
      const factor = sortDir === "asc" ? 1 : -1;
      switch (sortBy) {
        case "id":
          return a.id.localeCompare(b.id, "fr", { numeric: true }) * factor;
        case "date":
          return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * factor;
        case "client":
          return (a.customerName || a.email || "").localeCompare(b.customerName || b.email || "", "fr") * factor;
        case "articles": {
          const qtyA = (a.items || []).reduce((sum, it) => sum + (it.quantity || 1), 0);
          const qtyB = (b.items || []).reduce((sum, it) => sum + (it.quantity || 1), 0);
          return (qtyA - qtyB) * factor;
        }
        case "shipping":
          return (a.shippingMethod || "").localeCompare(b.shippingMethod || "", "fr") * factor;
        case "total":
          return ((a.total || 0) - (b.total || 0)) * factor;
        case "status":
          return (a.status || "").localeCompare(b.status || "", "fr") * factor;
        default:
          return 0;
      }
    });

  // Financial Calculations
  const totalRevenue = orders.reduce((acc, o) => acc + (o.total || 0), 0);
  const totalShipping = orders.reduce((acc, o) => acc + (o.shippingCost || 0), 0);
  const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;
  
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const currentMonthOrders = orders.filter((o) => {
    const d = new Date(o.createdAt);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });
  const currentMonthRevenue = currentMonthOrders.reduce((acc, o) => acc + (o.total || 0), 0);

  const totalItemsCount = orders.reduce((acc, o) => {
    return acc + (o.items ? o.items.reduce((itemAcc, item) => itemAcc + (item.quantity || 1), 0) : 0);
  }, 0);

  // Keep active selection valid & auto-select first order on desktop
  const activeSelectedOrder =
    (selectedOrder && filteredOrders.find((o) => o.id === selectedOrder.id)) ||
    filteredOrders[0] ||
    null;

  useEffect(() => {
    if (activeTab === "production") return;
    if (filteredOrders.length === 0) {
      if (selectedOrder !== null) setSelectedOrder(null);
      return;
    }
    if (!selectedOrder || !filteredOrders.some((o) => o.id === selectedOrder.id)) {
      setSelectedOrder(filteredOrders[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredOrders.length, activeTab, filterStatus, searchTerm]);

  // Keyboard ↑ / ↓ navigation through orders queue
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab === "production" || showCreateModal || showCustomLinkModal || showNoteModal) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      if (filteredOrders.length === 0) return;

      const curIdx = activeSelectedOrder
        ? filteredOrders.findIndex((o) => o.id === activeSelectedOrder.id)
        : -1;
      const nextIdx =
        e.key === "ArrowDown"
          ? Math.min(filteredOrders.length - 1, curIdx + 1)
          : Math.max(0, curIdx - 1);
      if (nextIdx !== curIdx && filteredOrders[nextIdx]) {
        e.preventDefault();
        setSelectedOrder(filteredOrders[nextIdx]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filteredOrders, activeSelectedOrder, activeTab, showCreateModal, showCustomLinkModal, showNoteModal]);

  const tabOrdersPool = orders.filter((o) =>
    activeTab === "archived" ? Boolean(o.archived) : !o.archived
  );
  const statusCounts = {
    all: tabOrdersPool.length,
    attente_impression: tabOrdersPool.filter((o) => o.status === "attente_impression").length,
    impression: tabOrdersPool.filter((o) => o.status === "impression").length,
    emballe: tabOrdersPool.filter((o) => o.status === "emballe").length,
    expedie: tabOrdersPool.filter((o) => o.status === "expedie").length,
    livre: tabOrdersPool.filter((o) => o.status === "livre").length,
  };

  return (
    <div className="w-full max-w-[1850px] mx-auto space-y-4 font-sans px-3 sm:px-6 lg:px-8 pb-8">
      {/* 1. COMPACT, FOCUSED TOP HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-black font-antonio uppercase tracking-tight text-gray-950 leading-none">
                Commandes
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-extrabold text-amber-900">
                🛠️ {orders.filter((o) => !o.archived && o.status === "attente_impression").length} à imprimer
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#E4E4E0] text-[11px] font-bold text-gray-700">
                CA mois : <strong className="font-mono text-gray-950">{currentMonthRevenue.toFixed(0)} €</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/admin/stats"
            className="h-9 px-3 rounded-xl text-xs font-bold border bg-white text-gray-700 border-[#E4E4E0] hover:border-gray-400 hover:text-black inline-flex items-center gap-1.5 transition-all"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#ff4f00]" />
            <span>Stats</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setShowCustomLinkModal(true);
              setGeneratedCustomUrl("");
              setCustomLinkError(null);
              setCustomLinkCopied(false);
            }}
            className="h-9 px-3.5 rounded-xl bg-white hover:bg-gray-50 border border-[#E4E4E0] hover:border-gray-400 text-gray-900 text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-gray-500" />
            <span>Lien sur-mesure</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="h-9 px-3.5 rounded-xl bg-white hover:bg-gray-50 border border-[#E4E4E0] hover:border-gray-400 text-gray-900 text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Manuelle</span>
          </button>

          <button
            type="button"
            onClick={fetchOrders}
            title="Actualiser les commandes"
            className="h-9 w-9 rounded-xl bg-white hover:bg-gray-50 border border-[#E4E4E0] hover:border-gray-400 text-gray-700 hover:text-black flex items-center justify-center transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#ff4f00]" : ""}`} />
          </button>
        </div>
      </div>

      {/* 2. UNIFIED NAVIGATION & FILTER BAR */}
      <div className="bg-white border border-[#E4E4E0] rounded-2xl p-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 shadow-2xs">
        {/* Left: Workspace Mode Switcher */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex items-center bg-[#FAF9F6] border border-[#E4E4E0] rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab("active");
                setMobileShowDetail(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "active"
                  ? "bg-white text-gray-950 shadow-2xs border border-[#E4E4E0]"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <span>En cours</span>
              <span className="text-[10px] font-mono font-black px-1.5 py-0.2 rounded-full bg-[#ff4f00]/10 text-[#ff4f00]">
                {activeOrdersCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("archived");
                setMobileShowDetail(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "archived"
                  ? "bg-white text-gray-950 shadow-2xs border border-[#E4E4E0]"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <span>Archivées</span>
              <span className="text-[10px] font-mono font-bold px-1.5 rounded-full bg-gray-100 text-gray-600">
                {archivedOrdersCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("production")}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "production"
                  ? "bg-gray-900 text-white shadow-2xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <span>🏭 Production</span>
            </button>
          </div>
        </div>

        {/* Right: Compact Search */}
        {activeTab !== "production" && (
          <div className="relative w-full xl:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Client, email, n°…"
              className="w-full h-9 bg-[#FAF9F6] border border-[#E4E4E0] focus:bg-white focus:border-[#ff4f00] rounded-xl pl-8 pr-3 text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none transition-colors"
            />
          </div>
        )}
      </div>

      {/* 3. MAIN WORKSPACE: PRODUCTION OR MASTER-DETAIL SPLIT-VIEW */}
      {activeTab === "production" ? (
        <ProductionColorBatcher orders={orders} />
      ) : loading ? (
        <div className="bg-white border border-[#E4E4E0] rounded-3xl py-20 text-center text-xs text-gray-500 font-bold uppercase tracking-widest animate-pulse">
          Chargement des commandes…
        </div>
      ) : error ? (
        <div className="bg-white border border-[#E4E4E0] rounded-3xl py-20 text-center text-xs text-red-600 font-bold">
          ⚠️ {error}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white border border-[#E4E4E0] rounded-3xl py-20 text-center space-y-2">
          <div className="text-3xl">📭</div>
          <p className="text-sm font-bold text-gray-900">Aucune commande ici</p>
          <p className="text-xs text-gray-500">
            Essayez un autre filtre de statut ou réinitialisez votre recherche.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT PANE: CLEAN SCROLLABLE ORDER QUEUE */}
          <div
            className={`lg:col-span-4 xl:col-span-4 space-y-2 lg:sticky lg:top-6 lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto lg:pr-1 ${
              mobileShowDetail ? "hidden lg:block" : "block"
            }`}
          >
            {filteredOrders.map((o) => {
              const isSelected = activeSelectedOrder?.id === o.id;
              const tombolaInfo = getTombolaOrderDetails(o);
              const visibleItems = (o.items || []).filter(
                (it) => !String(it.name || "").toLowerCase().trim().startsWith("frais de livraison")
              );
              const totalQty = visibleItems.reduce((acc, it) => acc + (it.quantity || 1), 0);
              const hasAnyPerso = visibleItems.some((it) => {
                const { mainName, options } = parseItemName(it.name);
                return (
                  Boolean((it as any).item_notes) ||
                  mainName.toLowerCase().includes("sur-mesure") ||
                  mainName.toLowerCase().includes("personnalis") ||
                  options.some((opt) => /touche\s*#?\d|précision|precision|note|gravure/i.test(opt))
                );
              });

              const statusBarColor =
                o.status === "attente_impression"
                  ? "bg-amber-400"
                  : o.status === "impression"
                  ? "bg-blue-500"
                  : o.status === "emballe"
                  ? "bg-purple-500"
                  : o.status === "livre"
                  ? "bg-teal-500"
                  : "bg-emerald-500";

              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setSelectedOrder(o);
                    setMobileShowDetail(true);
                  }}
                  className={`w-full text-left relative overflow-hidden rounded-2xl border p-3.5 pl-4 transition-all cursor-pointer ${
                    isSelected
                      ? "bg-white border-[#ff4f00] ring-2 ring-[#ff4f00]/15 shadow-sm"
                      : "bg-white/80 hover:bg-white border-[#E4E4E0] hover:border-gray-300"
                  }`}
                >
                  {/* Subtle left status strip */}
                  <span className={`absolute left-0 top-0 bottom-0 w-1 ${statusBarColor}`} />

                  {/* Row 1: Customer Name + Total */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-gray-950 truncate">
                        {o.customerName || o.email}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mt-0.5 flex-wrap">
                        <span className="font-mono font-bold text-gray-700">{o.id}</span>
                        <span>·</span>
                        <span>
                          {new Date(o.createdAt).toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                        <span>·</span>
                        <span>
                          {tombolaInfo
                            ? "🎟️ Tombola"
                            : o.shippingMethod === "pickup"
                            ? "📅 Retrait"
                            : o.shippingMethod === "denmark"
                            ? "🇩🇰 Danemark"
                            : o.shippingMethod === "relay"
                            ? "📦 Relais"
                            : "🚚 Colissimo"}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-black font-mono text-gray-950">
                        {o.total.toFixed(2).replace(".", ",")} €
                      </div>
                      <span className="text-[10px] text-gray-400 font-semibold">
                        {totalQty} art.
                      </span>
                    </div>
                  </div>

                  {/* Row 2: Mini Thumbnail Strip + Badges */}
                  <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-gray-100">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {!tombolaInfo && (
                        <div className="flex items-center -space-x-1.5">
                          {visibleItems.slice(0, 4).map((it, idx) => {
                            const { mainName } = parseItemName(it.name);
                            const { image } = resolveOrderItemProduct(it, mainName);
                            return image ? (
                              <img
                                key={idx}
                                src={image}
                                alt=""
                                className="w-7 h-7 rounded-lg object-cover border-2 border-white bg-gray-100 shadow-2xs"
                                loading="lazy"
                              />
                            ) : (
                              <span
                                key={idx}
                                className="w-7 h-7 rounded-lg border-2 border-white bg-[#FAF9F6] text-xs flex items-center justify-center shadow-2xs"
                              >
                                ✨
                              </span>
                            );
                          })}
                          {visibleItems.length > 4 && (
                            <span className="w-7 h-7 rounded-lg border-2 border-white bg-gray-900 text-white text-[9px] font-black flex items-center justify-center">
                              +{visibleItems.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                      {hasAnyPerso && (
                        <span className="px-1.5 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-[#ff4f00] text-[9px] font-black uppercase">
                          ⌨️ Perso
                        </span>
                      )}
                    </div>

                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shrink-0 ${
                        o.status === "attente_impression"
                          ? "bg-amber-50 text-amber-900 border-amber-200"
                          : o.status === "impression"
                          ? "bg-blue-50 text-blue-900 border-blue-200"
                          : o.status === "emballe"
                          ? "bg-purple-50 text-purple-900 border-purple-200"
                          : o.status === "livre"
                          ? "bg-teal-50 text-teal-900 border-teal-200"
                          : "bg-emerald-50 text-emerald-900 border-emerald-200"
                      }`}
                    >
                      {getStatusLabel(o.status)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT PANE: DEDICATED ORDER DETAIL WORKSPACE (NO POPUP!) */}
          <div
            className={`lg:col-span-8 xl:col-span-8 ${
              mobileShowDetail ? "block" : "hidden lg:block"
            }`}
          >
            {activeSelectedOrder && (
              <OrderDetailWorkspace
                order={activeSelectedOrder}
                tombolaInfo={getTombolaOrderDetails(activeSelectedOrder)}
                billingAddress={billingAddress}
                loadingBillingAddress={loadingBillingAddress}
                statusChangeLoading={statusChangeLoading === activeSelectedOrder.id}
                resyncingStripe={resyncingStripe}
                requestReviewLoading={requestReviewLoading === activeSelectedOrder.id}
                resendingEmail={resendingEmail === activeSelectedOrder.id}
                pickupLoading={pickupLoading === activeSelectedOrder.id}
                proposingSlotValue={proposingSlots[activeSelectedOrder.id] || ""}
                onProposingSlotChange={(val) =>
                  setProposingSlots((prev) => ({ ...prev, [activeSelectedOrder.id]: val }))
                }
                onConfirmPickupSlot={handleConfirmPickupSlot}
                onProposeAlternativeSlot={handleProposeAlternativeSlot}
                onSendPickupSlotsMessage={handleSendPickupSlotsMessage}
                onMarkPickupConfirmed={handleMarkPickupConfirmed}
                onUpdateStatus={handleUpdateStatus}
                onToggleArchive={handleToggleArchive}
                onRequestReview={(ord) => handleRequestReview(ord as Order)}
                onResendEmail={(ordId) => handleResendEmail(ordId, activeSelectedOrder.email)}
                onOpenNoteModal={() => {
                  setNoteText("");
                  setShowNoteModal(true);
                }}
                onResyncStripe={handleResyncStripeItems}
                onSaveAddress={handleSaveOrderAddressDirect}
                onLabelCreated={({ trackingNumber, markAsPacked }) => {
                  refreshStoredLabels();
                  setSelectedOrder((prev) =>
                    prev
                      ? {
                          ...prev,
                          trackingNumber: trackingNumber || prev.trackingNumber,
                          status: markAsPacked ? "emballe" : prev.status,
                        }
                      : null
                  );
                  setOrders((prev) =>
                    prev.map((o) =>
                      o.id === activeSelectedOrder.id
                        ? {
                            ...o,
                            trackingNumber: trackingNumber || o.trackingNumber,
                            status: markAsPacked ? "emballe" : o.status,
                          }
                        : o
                    )
                  );
                }}
                resolveItemProduct={(item, mainName) =>
                  resolveOrderItemProduct(item as OrderItem, mainName)
                }
                formatPickupSlot={formatPickupSlot}
                onBackMobile={() => setMobileShowDetail(false)}
              />
            )}
          </div>
        </div>
      )}

      {/* Create Manual Order Popup Modal */}
      {showCreateModal && (
        <div
          onClick={() => setShowCreateModal(false)}
          className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-2xl space-y-6 p-6 sm:p-8 text-gray-900"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <span className="text-[10px] uppercase font-extrabold text-emerald-700 tracking-wider">
                  Saisie d&apos;une commande client
                </span>
                <h3 className="text-xl font-black font-antonio text-gray-950 mt-0.5 uppercase">
                  ➕ Nouvelle Commande Manuelle
                </h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-900 transition-colors cursor-pointer font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateManualOrder} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 uppercase">Nom du client</label>
                <input
                  type="text"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="ex: Jean Dupont"
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-900 focus:outline-none focus:border-[#ff4f00] focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 uppercase">
                  Adresse Email du client <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={newCustomerEmail}
                  onChange={(e) => setNewCustomerEmail(e.target.value)}
                  placeholder="ex: client@gmail.com"
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-900 focus:outline-none focus:border-[#ff4f00] focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700 uppercase">Téléphone (optionnel)</label>
                  <input
                    type="text"
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    placeholder="06 12 34 56 78"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#ff4f00] focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700 uppercase">Montant Total Payé (€)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={newTotal}
                    onChange={(e) => setNewTotal(e.target.value)}
                    placeholder="6.00"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-emerald-700 focus:outline-none focus:border-[#ff4f00] focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1 bg-amber-50 border border-amber-200 rounded-2xl p-3.5">
                <label className="text-xs font-bold text-amber-900 uppercase flex items-center gap-1">
                  <span>🎟️</span> Cases de Tombola (ex: 5, 12, 14)
                </label>
                <input
                  type="text"
                  value={newTombolaCases}
                  onChange={(e) => setNewTombolaCases(e.target.value)}
                  placeholder="5, 12, 14"
                  className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-amber-950 focus:outline-none focus:border-amber-500"
                />
                <p className="text-[10px] text-amber-800/80 mt-1">
                  Si vous saisissez des numéros, ces cases seront réservées en grille et l&apos;article sera libellé automatiquement.
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="sendEmailCheck"
                  checked={newSendEmail}
                  onChange={(e) => setNewSendEmail(e.target.checked)}
                  className="w-4 h-4 accent-[#ff4f00] rounded cursor-pointer"
                />
                <label htmlFor="sendEmailCheck" className="text-xs font-bold text-gray-700 cursor-pointer">
                  Envoyer immédiatement un e-mail de confirmation au client 📧
                </label>
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 py-3 bg-[#ff4f00] hover:bg-[#e04500] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2"
                >
                  {createLoading ? "Création..." : "Valider & Enregistrer ✓"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Send Note Modal Popup */}
      {showNoteModal && selectedOrder && (
        <div
          onClick={() => setShowNoteModal(false)}
          className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-2xl space-y-6 p-6 sm:p-8 text-gray-900"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <span className="text-[10px] uppercase font-extrabold text-amber-700 tracking-wider">
                  Commande {selectedOrder.id}
                </span>
                <h3 className="text-xl font-black font-antonio text-gray-950 mt-0.5 uppercase">
                  💬 Envoyer une note au client
                </h3>
              </div>
              <button
                onClick={() => setShowNoteModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-900 transition-colors cursor-pointer font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendOrderNote} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 uppercase">Destinataire</label>
                <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-700">
                  <div className="font-bold text-gray-950">{selectedOrder.customerName || "Client"}</div>
                  <div className="text-gray-500">{selectedOrder.email}</div>
                  <div className="text-[10px] text-amber-800 mt-1 font-semibold">
                    📩 Une copie de cet e-mail sera également envoyée à l&apos;administrateur.
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700 uppercase">
                  Message / Note pour le client <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={5}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Tapez ici le message à transmettre au client par e-mail (ex: Nous avons pris en compte votre précision pour la couleur, votre colis part cet après-midi !)..."
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl p-3.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#ff4f00] focus:bg-white leading-relaxed"
                  required
                />
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowNoteModal(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={sendingNoteLoading || !noteText.trim()}
                  className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-amber-950 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2"
                >
                  {sendingNoteLoading ? "Envoi en cours..." : "Envoyer l'e-mail 📧"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Générateur de Lien de Commande Sur-Mesure */}
      {showCustomLinkModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowCustomLinkModal(false)}
        >
          <div
            className="bg-white border border-gray-200 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 font-sans"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[10px] font-mono font-black uppercase tracking-wider text-[#ff4f00] mb-1.5">
                  ✨ Hors-catalogue
                </span>
                <h3 className="text-xl font-black font-antonio uppercase tracking-tight text-gray-950">
                  Lien de commande sur-mesure
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Génère un lien privé signé qui ajoute cet article au panier de la cliente (choix Mondial Relay / Colissimo + paiement Stripe normal).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomLinkModal(false)}
                className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center font-bold cursor-pointer shrink-0"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleGenerateCustomLink} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 uppercase block">
                  Nom de l&apos;article <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customItemName}
                  onChange={(e) => setCustomItemName(e.target.value)}
                  placeholder="Ex: Support de manette sur-mesure"
                  className="w-full h-11 px-3.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#ff4f00] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 uppercase block">
                    Prix unitaire (€) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.50"
                    required
                    value={customItemPrice}
                    onChange={(e) => setCustomItemPrice(e.target.value)}
                    placeholder="15.00"
                    className="w-full h-11 px-3.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#ff4f00] focus:bg-white font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 uppercase block">
                    Quantité
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={customItemQty}
                    onChange={(e) => setCustomItemQty(e.target.value)}
                    className="w-full h-11 px-3.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-gray-900 focus:outline-none focus:border-[#ff4f00] focus:bg-white font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 uppercase block">
                  Précision / couleur (optionnel)
                </label>
                <input
                  type="text"
                  value={customItemNote}
                  onChange={(e) => setCustomItemNote(e.target.value)}
                  placeholder="Ex: Couleur Noir Mat — Manette PS5"
                  className="w-full h-11 px-3.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#ff4f00] focus:bg-white"
                />
              </div>

              {customLinkError && (
                <div className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  ⚠️ {customLinkError}
                </div>
              )}

              {generatedCustomUrl && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2.5">
                  <div className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Lien privé prêt à envoyer !</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={generatedCustomUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className="flex-1 h-9 px-3 bg-white border border-emerald-200 rounded-lg text-[11px] font-mono text-gray-800 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedCustomUrl);
                        setCustomLinkCopied(true);
                        setTimeout(() => setCustomLinkCopied(false), 2500);
                      }}
                      className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                    >
                      {customLinkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{customLinkCopied ? "Copié !" : "Copier"}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCustomLinkModal(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                >
                  Fermer
                </button>
                <button
                  type="submit"
                  disabled={customLinkLoading || !customItemName.trim() || !customItemPrice}
                  className="flex-1 py-3 bg-[#ff4f00] hover:bg-[#e64600] disabled:opacity-50 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md"
                >
                  {customLinkLoading ? "Génération..." : "Générer le lien 🔗"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

