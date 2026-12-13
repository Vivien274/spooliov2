"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Check, ExternalLink, Calendar, Store, Truck, Package, LayoutGrid, List, Printer } from "lucide-react";
import { useAdminTheme } from "../AdminThemeContext";
import { getItemProductUrl, parseItemName, printOrderPackingSlip } from "@/lib/orderUtils";
import OrderItemOptionsViewer from "@/components/OrderItemOptionsViewer";
import ProductionColorBatcher from "@/components/ProductionColorBatcher";
import SendcloudLabelPanel from "@/components/admin/SendcloudLabelPanel";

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
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [statusChangeLoading, setStatusChangeLoading] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<"active" | "archived" | "production">("active");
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
        alert(data.error || "Erreur lors de la resynchronisation Stripe.");
        return;
      }
      const updatedItems = data.items || [];
      setSelectedOrder((prev) => (prev ? { ...prev, items: updatedItems } : null));
      setOrders((prev) =>
        prev.map((o) => (o.id === selectedOrder.id ? { ...o, items: updatedItems } : o))
      );
    } catch {
      alert("Erreur réseau lors de la resynchronisation Stripe.");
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
        alert("⚠️ Échec de la mise à jour de l'archivage.");
      }
    } catch (e) {
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, archived: currentArchived } : o));
      alert("Erreur réseau lors de l'archivage.");
    }
  };

  const handleSendOrderNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !noteText.trim()) {
      alert("Veuillez saisir un message pour le client.");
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
        alert(`✅ ${data.message}`);
        setShowNoteModal(false);
        setNoteText("");
      } else {
        alert(`⚠️ ${data.error || "Erreur lors de l'envoi de la note."}`);
      }
    } catch (err) {
      alert("Erreur réseau lors de l'envoi de la note.");
    } finally {
      setSendingNoteLoading(false);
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
        alert("✅ Adresse de livraison enregistrée avec succès !");
      } else {
        alert("⚠️ Échec de l'enregistrement de l'adresse.");
      }
    } catch (e) {
      alert("Erreur réseau lors de la mise à jour de l'adresse.");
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
        alert(`✅ ${data.message || "Email renvoyé avec succès !"}`);
      } else {
        alert(`⚠️ ${data.error || "Erreur lors du renvoi de l'email."}`);
      }
    } catch (e) {
      alert("Erreur réseau lors de l'envoi.");
    } finally {
      setResendingEmail(null);
    }
  };

  const [requestReviewLoading, setRequestReviewLoading] = useState<string | null>(null);

  const handleRequestReview = async (order: Order) => {
    if (!confirm(`Envoyer un e-mail de relance d'avis client (Google + Site) à ${order.customerName || "ce client"} (${order.email}) ?`)) {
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
        alert(`✅ ${data.message}`);
        setOrders(prev => prev.map(o => o.id === order.id ? { ...o, reviewRequestedAt: data.reviewRequestedAt } as any : o));
        if (selectedOrder && selectedOrder.id === order.id) {
          setSelectedOrder(prev => prev ? { ...prev, reviewRequestedAt: data.reviewRequestedAt } as any : null);
        }
      } else {
        alert(`⚠️ ${data.error || "Erreur lors de l'envoi de la relance pour avis."}`);
      }
    } catch (err) {
      alert("Erreur réseau lors de la relance d'avis.");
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
      alert("Veuillez saisir l'email du client.");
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
        alert(`✅ ${data.message}`);
        setShowCreateModal(false);
        setNewCustomerName("");
        setNewCustomerEmail("");
        setNewCustomerPhone("");
        setNewTombolaCases("");
        setNewItemName("");
        setNewTotal("6.00");
        fetchOrders();
      } else {
        alert(`⚠️ ${data.error || "Erreur lors de la création."}`);
      }
    } catch (err) {
      alert("Erreur réseau lors de la création.");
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
      alert("Aucune commande à expédier à exporter.");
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
      } else {
        const data = await res.json();
        alert(data.error || "Erreur de mise à jour.");
      }
    } catch (e) {
      alert("Erreur de connexion.");
    } finally {
      setStatusChangeLoading(null);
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
      } else {
        const data = await res.json();
        alert(data.error || "Erreur lors de la validation.");
      }
    } catch (e) {
      alert("Erreur réseau.");
    } finally {
      setPickupLoading(null);
    }
  };

  const handleProposeAlternativeSlot = async (orderId: string) => {
    const alternativeSlot = proposingSlots[orderId];
    if (!alternativeSlot) {
      alert("Veuillez d'abord sélectionner une date/heure alternative.");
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
      } else {
        const data = await res.json();
        alert(data.error || "Erreur lors de la proposition.");
      }
    } catch (e) {
      alert("Erreur réseau.");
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

  return (
    <div className="w-full max-w-[1850px] mx-auto space-y-6 font-sans px-3 sm:px-6 lg:px-8">
      {/* Upper header action section */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <nav className={`text-[10px] uppercase font-bold tracking-wider ${cls.textFaint} mb-1`}>
            <Link href="/admin" className="hover:text-white transition-colors">Admin</Link>
            <span className="mx-2">&rarr;</span>
            <span>Commandes</span>
          </nav>
          <h1 className={`text-3xl font-black font-antonio uppercase tracking-tight ${cls.textMain}`}>Gestion des commandes</h1>
          <p className={`text-sm ${cls.textMuted} mt-1`}>
            {activeOrdersCount} actives en cours · {archivedOrdersCount} archivées · {orders.filter(o => !o.archived && o.status === "attente_impression").length} nouvelles à imprimer
          </p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <button
            onClick={() => {
              setShowCustomLinkModal(true);
              setGeneratedCustomUrl("");
              setCustomLinkError(null);
              setCustomLinkCopied(false);
            }}
            className="text-xs px-4 py-2 border border-[#ff4f00]/30 bg-[#ff4f00] text-white hover:bg-[#e64600] rounded-xl font-bold transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
          >
            <span>🔗</span>
            <span>Lien commande sur-mesure</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="text-xs px-4 py-2 border border-emerald-500/40 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500 hover:text-black rounded-xl font-bold transition-all cursor-pointer shadow-md flex items-center gap-1.5"
          >
            <span>➕</span>
            <span>Créer une commande</span>
          </button>
          <button
            onClick={handleExportBoxtalCSV}
            className="text-xs px-4 py-2 border border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-xl font-bold transition-all cursor-pointer"
          >
            Exporter pour Boxtal 📤
          </button>
          <button
            onClick={fetchOrders}
            className={`text-xs font-bold px-4 py-2 border ${cls.border} ${cls.inputBg} rounded-xl text-gray-800 hover:text-black hover:bg-gray-100 hover:border-gray-400 cursor-pointer transition-all`}
          >
            Rafraîchir 🔄
          </button>
        </div>
      </div>

      {/* Financial Overview Cards Banner */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        {/* KPI 1: CA Total */}
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:border-emerald-300 hover:shadow-sm transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-extrabold tracking-wider text-emerald-800">CA Total Cumulé</span>
            <span className="text-base">💰</span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-antonio text-gray-950 tracking-tight">
              {totalRevenue.toFixed(2)}€
            </div>
            <span className="text-[10px] text-gray-500 font-semibold">Toutes commandes ({orders.length})</span>
          </div>
        </div>

        {/* KPI 2: CA Ce Mois-ci */}
        <div className="bg-white border border-orange-200/80 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:border-orange-300 hover:shadow-sm transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-extrabold tracking-wider text-[#ff4f00]">CA Ce Mois-ci</span>
            <span className="text-base">📅</span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-antonio text-gray-950 tracking-tight">
              {currentMonthRevenue.toFixed(2)}€
            </div>
            <span className="text-[10px] text-gray-500 font-semibold">{currentMonthOrders.length} commande(s) ce mois</span>
          </div>
        </div>

        {/* KPI 3: Panier Moyen */}
        <div className="bg-white border border-blue-200/80 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:border-blue-300 hover:shadow-sm transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-extrabold tracking-wider text-blue-800">Panier Moyen</span>
            <span className="text-base">📈</span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-antonio text-gray-950 tracking-tight">
              {avgOrderValue.toFixed(2)}€
            </div>
            <span className="text-[10px] text-gray-500 font-semibold">Par commande client</span>
          </div>
        </div>

        {/* KPI 4: Frais d'Envoi Encaissés */}
        <div className="bg-white border border-purple-200/80 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:border-purple-300 hover:shadow-sm transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-extrabold tracking-wider text-purple-800">Port Encaissé</span>
            <span className="text-base">🚚</span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-antonio text-gray-950 tracking-tight">
              {totalShipping.toFixed(2)}€
            </div>
            <span className="text-[10px] text-gray-500 font-semibold">Livraisons & Relais</span>
          </div>
        </div>

        {/* KPI 5: Total Articles Vendus */}
        <div className="bg-white border border-amber-200/80 rounded-2xl p-4 flex flex-col justify-between shadow-xs hover:border-amber-300 hover:shadow-sm transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-extrabold tracking-wider text-amber-800">Articles Vendus</span>
            <span className="text-base">📦</span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black font-antonio text-gray-950 tracking-tight">
              {totalItemsCount}
            </div>
            <span className="text-[10px] text-gray-500 font-semibold">Créations & Fidgets</span>
          </div>
        </div>
      </div>

      {/* Main Mode Tabs: En cours vs Archivées */}
      <div className="flex items-center gap-3 border-b border-gray-200 pb-3">
        <button
          onClick={() => setActiveTab("active")}
          className={`px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2.5 cursor-pointer ${
            activeTab === "active"
              ? "bg-[#ff4f00] text-white shadow-md shadow-[#ff4f00]/25"
              : "bg-white text-gray-700 hover:text-black hover:bg-gray-100 border border-gray-200"
          }`}
        >
          <span>📦 Commandes En Cours</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            activeTab === "active" ? "bg-white/25 text-white" : "bg-gray-100 text-gray-700"
          }`}>
            {activeOrdersCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("archived")}
          className={`px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2.5 cursor-pointer ${
            activeTab === "archived"
              ? "bg-purple-600 text-white shadow-md shadow-purple-600/25"
              : "bg-white text-gray-700 hover:text-black hover:bg-gray-100 border border-gray-200"
          }`}
        >
          <span>🗄️ Commandes Archivées</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            activeTab === "archived" ? "bg-white/25 text-white" : "bg-gray-100 text-gray-700"
          }`}>
            {archivedOrdersCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("production")}
          className={`px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2.5 cursor-pointer ${
            activeTab === "production"
              ? "bg-gray-900 text-white shadow-md shadow-gray-900/20"
              : "bg-white text-gray-700 hover:text-black hover:bg-gray-100 border border-gray-200"
          }`}
        >
          <span>🏭 Vue Production (Par Couleur)</span>
        </button>
      </div>

      {activeTab === "production" ? (
        <ProductionColorBatcher orders={orders} />
      ) : (
        <>
          {/* Search & Status Tabs Filters */}
          <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
            <div className="relative flex-1 w-full max-w-md">
              <svg className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher par client, email ou numéro..."
                className="w-full bg-white border border-gray-300 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#ff4f00] focus:ring-1 focus:ring-[#ff4f00] transition-colors"
              />
            </div>
            <div className="flex gap-1.5 flex-wrap items-center">
              {[
                { id: "all", label: "Toutes" },
                { id: "attente_impression", label: "À imprimer 🛠️" },
                { id: "impression", label: "En impression ⏳" },
                { id: "emballe", label: "Emballées 📦" },
                { id: "expedie", label: "Expédiées 🚚" },
                { id: "livre", label: "Livrées ✅" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    filterStatus === tab.id
                      ? "bg-gray-900 text-white border-gray-900 shadow-xs"
                      : "bg-white border-gray-200 text-gray-700 hover:border-gray-400 hover:text-black"
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              ))}

              {/* View Mode Switcher (Cartes / Tableau) */}
              <div className="inline-flex items-center bg-white border border-gray-200 rounded-xl p-0.5 ml-1 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    viewMode === "cards"
                      ? "bg-[#ff4f00] text-white shadow-2xs"
                      : "text-gray-600 hover:text-gray-950"
                  }`}
                  title="Affichage en cartes"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Cartes</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    viewMode === "table"
                      ? "bg-[#ff4f00] text-white shadow-2xs"
                      : "text-gray-600 hover:text-gray-950"
                  }`}
                  title="Affichage en tableau"
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tableau</span>
                </button>
              </div>
            </div>
          </div>

          {/* Orders List (Cards or Table) */}
          {loading ? (
            <div className="bg-white border border-gray-200 rounded-3xl py-16 text-center text-xs text-gray-500 font-bold uppercase tracking-widest font-sans animate-pulse shadow-xs">
              Chargement de l&apos;historique des commandes...
            </div>
          ) : error ? (
            <div className="bg-white border border-gray-200 rounded-3xl py-16 text-center text-xs text-red-600 font-bold font-sans shadow-xs">
              ⚠️ {error}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-3xl py-16 text-center text-xs text-gray-500 font-medium font-sans shadow-xs">
              Aucune commande ne correspond aux critères sélectionnés.
            </div>
          ) : viewMode === "cards" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredOrders.map((o) => {
                const tombolaInfo = getTombolaOrderDetails(o);
                const visibleItems = (o.items || []).filter(
                  (it) => !String(it.name || "").toLowerCase().trim().startsWith("frais de livraison")
                );
                const totalQty = visibleItems.reduce((acc, it) => acc + (it.quantity || 1), 0);

                return (
                  <div
                    key={o.id}
                    onClick={() => setSelectedOrder(o)}
                    className="bg-white border border-[#E4E4E0] hover:border-[#ff4f00]/60 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-2xs hover:shadow-md transition-all cursor-pointer group"
                  >
                    {/* Card Header: Order ID + Date + 1-Click Status Selector */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-extrabold text-xs bg-gray-100 border border-gray-200 text-gray-900 px-2.5 py-1 rounded-lg shrink-0">
                            {o.id}
                          </span>
                          <span className="text-[11px] font-semibold text-gray-500 truncate">
                            {new Date(o.createdAt).toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                          <select
                            value={o.status}
                            disabled={statusChangeLoading === o.id}
                            onChange={(e) => handleUpdateStatus(o.id, e.target.value)}
                            aria-label={`Changer le statut de la commande ${o.id}`}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border cursor-pointer focus:outline-none transition-all disabled:opacity-60 ${
                              o.status === "attente_impression"
                                ? "bg-amber-50 text-amber-900 border-amber-300"
                                : o.status === "impression"
                                ? "bg-blue-50 text-blue-900 border-blue-300"
                                : o.status === "emballe"
                                ? "bg-purple-50 text-purple-900 border-purple-300"
                                : o.status === "livre"
                                ? "bg-teal-50 text-teal-900 border-teal-300"
                                : "bg-emerald-50 text-emerald-900 border-emerald-300"
                            }`}
                          >
                            <option value="attente_impression">À imprimer 🛠️</option>
                            <option value="impression">En impression ⏳</option>
                            <option value="emballe">Emballé 📦</option>
                            <option value="expedie">Expédié 🚚</option>
                            <option value="livre">Livré ✅</option>
                          </select>
                        </div>
                      </div>

                      {/* Client + Shipping Row */}
                      <div className="flex items-start justify-between gap-3 bg-[#FAF9F6] border border-[#E4E4E0]/80 rounded-xl p-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-extrabold text-gray-950 truncate">
                            {o.customerName || "Client sans nom"}
                          </div>
                          <div className="text-[11px] text-gray-500 font-mono truncate">
                            {o.email}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-gray-200 text-[11px] font-bold text-gray-800 shadow-2xs">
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
                          {o.trackingNumber && (
                            <a
                              href={
                                storedLabelsMap[o.id]?.trackingUrl ||
                                (o.shippingMethod === "relay"
                                  ? `https://www.mondialrelay.fr/suivi-de-colis?numeroColis=${o.trackingNumber}`
                                  : `https://www.laposte.fr/outils/suivre-un-envoi?code=${o.trackingNumber}`)
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="block font-mono text-[9px] font-bold text-emerald-700 hover:text-[#ff4f00] hover:underline mt-1 truncate max-w-[135px]"
                              title="Ouvrir le suivi du colis"
                            >
                              ✓ {o.trackingNumber} ↗
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Relay or Pickup highlight */}
                      {!tombolaInfo && o.relayDetails && (
                        <div className="text-[11px] text-gray-600 flex items-center gap-1.5 px-1 truncate">
                          <span className="shrink-0">🏪</span>
                          <span className="font-semibold text-gray-800 truncate">
                            {o.relayDetails.name}
                          </span>
                          {o.relayDetails.zip && (
                            <span className="text-gray-400 shrink-0">({o.relayDetails.zip})</span>
                          )}
                        </div>
                      )}
                      {!tombolaInfo && o.shippingMethod === "pickup" && (
                        <div className="text-[11px] font-bold px-1 text-orange-700 truncate">
                          📅 Créneau : {formatPickupSlot(o.pickupSlotConfirmed || o.pickupSlotRequested)}
                        </div>
                      )}

                      {/* Items Preview with Product Thumbnails */}
                      {tombolaInfo ? (
                        <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 space-y-1.5">
                          <div className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                            <span>🎟️</span>
                            <span>
                              {tombolaInfo.totalTickets} ticket{tombolaInfo.totalTickets > 1 ? "s" : ""} Tombola
                            </span>
                          </div>
                          {tombolaInfo.cases.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {tombolaInfo.cases.map((cNum, cIdx) => (
                                <span
                                  key={cIdx}
                                  className="bg-amber-100 border border-amber-300 text-amber-900 font-mono font-bold text-[10px] px-1.5 py-0.5 rounded-md"
                                >
                                  {cNum}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2 pt-0.5">
                          {visibleItems.slice(0, 3).map((item, idx) => {
                            const { mainName, options } = parseItemName(item.name);
                            const isDonation = mainName.toLowerCase().includes("don de soutien");
                            const isTombola =
                              mainName.toLowerCase().includes("tombola") ||
                              mainName.toLowerCase().includes("ticket");
                            const isPack = Boolean(
                              (item as any).isPack || mainName.toLowerCase().startsWith("pack")
                            );
                            const { url: productUrl, image: productImage } = resolveOrderItemProduct(
                              item,
                              mainName
                            );
                            const cleanOpts = options.filter((opt) => !opt.includes("_configUrl"));
                            const persoOpts = cleanOpts.filter((opt) =>
                              /touche\s*#?\d|précision|precision|note|gravure|texte/i.test(opt)
                            );
                            const otherOpts = cleanOpts.filter((opt) => !persoOpts.includes(opt));
                            const prioritizedOpts = [...persoOpts, ...otherOpts];
                            const hasPerso =
                              persoOpts.length > 0 ||
                              Boolean((item as any).item_notes) ||
                              mainName.toLowerCase().includes("sur-mesure") ||
                              mainName.toLowerCase().includes("personnalis");

                            return (
                              <div key={idx} className="flex items-center gap-2.5 min-w-0">
                                {productImage ? (
                                  <img
                                    src={productImage}
                                    alt={mainName}
                                    className="w-9 h-9 rounded-lg object-cover bg-gray-100 border border-gray-200 shrink-0"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-lg bg-gray-100 border border-gray-200 shrink-0 flex items-center justify-center text-sm select-none">
                                    {isDonation ? "❤️" : isTombola ? "🎟️" : isPack ? "🎁" : hasPerso ? "⌨️" : "📦"}
                                  </div>
                                )}

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={`inline-flex items-center justify-center font-mono font-black text-[10px] px-1.5 py-0.5 rounded-md shrink-0 ${
                                        isPack
                                          ? "bg-orange-500 text-white"
                                          : "bg-[#ff4f00]/10 text-[#ff4f00] border border-[#ff4f00]/25"
                                      }`}
                                    >
                                      x{item.quantity}
                                    </span>
                                    {productUrl ? (
                                      <a
                                        href={productUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        className="font-bold text-gray-900 hover:text-[#ff4f00] hover:underline text-xs truncate"
                                        title={`Ouvrir ${mainName}`}
                                      >
                                        {mainName}
                                      </a>
                                    ) : (
                                      <span className="font-bold text-gray-900 text-xs truncate">
                                        {mainName}
                                      </span>
                                    )}
                                    {hasPerso && (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-[#ff4f00] text-[9px] font-black uppercase tracking-tight shrink-0">
                                        ⌨️ Perso
                                      </span>
                                    )}
                                  </div>
                                  {(prioritizedOpts.length > 0 || (item as any).item_notes) && (
                                    <div className="text-[10px] text-gray-500 truncate mt-0.5">
                                      {(item as any).item_notes && (
                                        <span className="font-bold text-[#ff4f00] mr-1.5">
                                          « {(item as any).item_notes} »
                                        </span>
                                      )}
                                      {prioritizedOpts.slice(0, 3).join(" · ")}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                          {visibleItems.length > 3 && (
                            <div className="text-[#ff4f00] font-bold text-[11px] pl-11">
                              + {visibleItems.length - 3} autre{visibleItems.length - 3 > 1 ? "s" : ""} article
                              {visibleItems.length - 3 > 1 ? "s" : ""}…
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Card Footer: Total + Quick Actions */}
                    <div
                      className="pt-3.5 border-t border-gray-100 flex items-center justify-between gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div>
                        <div className="text-lg font-black font-antonio text-gray-950 leading-none tracking-tight">
                          {o.total.toFixed(2).replace(".", ",")} €
                        </div>
                        <span className="text-[10px] font-semibold text-gray-400">
                          {totalQty} article{totalQty > 1 ? "s" : ""}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {storedLabelsMap[o.id]?.labelUrlA6 && (
                          <button
                            type="button"
                            disabled={quickPrintingId === o.id}
                            onClick={() =>
                              handleQuickReprintMunbyn(o.id, storedLabelsMap[o.id].labelUrlA6!)
                            }
                            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 transition-all cursor-pointer flex items-center gap-1 disabled:opacity-50"
                            title="Réimprimer l'étiquette sur la MUNBYN (1 clic)"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRequestReview(o)}
                          disabled={requestReviewLoading === o.id}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                            (o as any).reviewRequestedAt
                              ? "bg-purple-50 text-purple-900 border-purple-200"
                              : "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100"
                          }`}
                          title={
                            (o as any).reviewRequestedAt
                              ? "Relance avis déjà envoyée"
                              : "Envoyer un e-mail de relance d'avis"
                          }
                        >
                          <span>⭐️</span>
                          <span className="hidden sm:inline">
                            {requestReviewLoading === o.id
                              ? "..."
                              : (o as any).reviewRequestedAt
                              ? "Relancé"
                              : "Avis"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleArchive(o.id, Boolean(o.archived))}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            o.archived
                              ? "bg-purple-50 text-purple-900 border-purple-200 hover:bg-purple-100"
                              : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100 hover:text-black"
                          }`}
                          title={o.archived ? "Désarchiver" : "Archiver"}
                        >
                          {o.archived ? "📥" : "🗄️"}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          className="px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-gray-900 group-hover:bg-[#ff4f00] text-white transition-colors cursor-pointer"
                        >
                          Ouvrir →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-sm table-auto border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50/80">
                      {[
                        { key: "id" as const, label: "ID", align: "text-left", cls: "px-4 py-3.5 pl-6 min-w-[135px] whitespace-nowrap" },
                        { key: "date" as const, label: "Date", align: "text-left", cls: "px-4 py-3.5 w-[120px] whitespace-nowrap" },
                        { key: "client" as const, label: "Client", align: "text-left", cls: "px-4 py-3.5 w-[180px]" },
                        { key: "articles" as const, label: "Articles", align: "text-left", cls: "px-4 py-3.5 min-w-[280px]" },
                        { key: "shipping" as const, label: "Livraison / Relais", align: "text-left", cls: "px-4 py-3.5 w-[200px]" },
                        { key: "total" as const, label: "Total", align: "text-right", cls: "px-4 py-3.5 w-[110px] whitespace-nowrap" },
                        { key: "status" as const, label: "Statut", align: "text-center", cls: "px-4 py-3.5 w-[150px] whitespace-nowrap" },
                      ].map((col) => {
                        const isActive = sortBy === col.key;
                        return (
                          <th
                            key={col.key}
                            onClick={() => handleSort(col.key)}
                            className={`${col.align} text-[11px] font-extrabold text-gray-600 uppercase tracking-wider ${col.cls} cursor-pointer select-none hover:text-[#ff4f00] transition-colors group/sort`}
                          >
                            <span className={`inline-flex items-center gap-1 ${col.align === "text-right" ? "justify-end w-full" : col.align === "text-center" ? "justify-center w-full" : ""}`}>
                              <span>{col.label}</span>
                              <span className={`text-[10px] transition-opacity ${isActive ? "opacity-100 text-[#ff4f00]" : "opacity-35 group-hover/sort:opacity-80"}`}>
                                {isActive ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
                              </span>
                            </span>
                          </th>
                        );
                      })}
                      <th className="text-right text-[11px] font-extrabold text-gray-600 uppercase tracking-wider px-4 py-3.5 pr-6 w-[220px]">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredOrders.map((o) => {
                      const tombolaInfo = getTombolaOrderDetails(o);

                      return (
                        <tr 
                          key={o.id} 
                          onClick={() => setSelectedOrder(o)}
                          className="hover:bg-gray-50/80 transition-colors text-[13px] cursor-pointer"
                        >
                          <td className="px-4 pl-6 py-4 font-mono font-bold select-all whitespace-nowrap min-w-[135px]">
                            <span className="inline-block bg-gray-100 border border-gray-200 text-gray-800 px-2.5 py-1 rounded-md text-xs whitespace-nowrap">
                              {o.id}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-gray-600 font-medium text-xs">
                            {new Date(o.createdAt).toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "short",
                              year: "numeric"
                            })}
                          </td>
                          <td className="px-5 py-4 min-w-[150px]">
                            <span className="block font-bold text-gray-950">{o.customerName || "—"}</span>
                            <span className="block text-[11px] text-gray-500 font-mono truncate">{o.email}</span>
                          </td>
                          <td className="px-5 py-4 min-w-[240px]">
                            {tombolaInfo ? (
                              <div className="flex flex-col gap-1 py-0.5">
                                <div className="flex items-center gap-1.5 font-bold text-amber-900 text-xs">
                                  <span>🎟️</span>
                                  <span>{tombolaInfo.totalTickets} ticket{tombolaInfo.totalTickets > 1 ? "s" : ""} Tombola</span>
                                  <span className="text-[10px] text-amber-700 font-mono font-normal">
                                    ({tombolaInfo.cases.length} case{tombolaInfo.cases.length > 1 ? "s" : ""})
                                  </span>
                                </div>
                                {tombolaInfo.cases.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1 text-[10px] pt-0.5">
                                    <span className="text-gray-600 font-semibold mr-0.5">Cases :</span>
                                    {tombolaInfo.cases.map((cNum, cIdx) => (
                                      <span key={cIdx} className="bg-amber-100 border border-amber-300 text-amber-900 font-mono font-bold text-[10px] px-1.5 py-0.5 rounded-md">
                                        {cNum}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-1.5">
                                {(o.items || []).slice(0, 3).map((item, idx) => {
                                  const { mainName } = parseItemName(item.name);
                                  const isDonation = mainName.toLowerCase().includes("don de soutien");
                                  const isTombola = mainName.toLowerCase().includes("tombola") || mainName.toLowerCase().includes("ticket");
                                  const isPack = Boolean((item as any).isPack || mainName.toLowerCase().startsWith("pack"));
                                  const { url: productUrl } = resolveOrderItemProduct(item, mainName);

                                  return (
                                    <div key={idx} className="flex flex-col gap-0.5">
                                      <div className="flex items-center gap-1.5">
                                        <span className={`inline-flex items-center justify-center font-mono font-black text-[10px] px-1.5 py-0.5 rounded-md shrink-0 ${
                                          isDonation 
                                            ? "bg-rose-100 text-rose-800 border border-rose-300"
                                            : isTombola
                                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                                            : isPack
                                            ? "bg-orange-500 text-white border border-orange-600 shadow-2xs"
                                            : "bg-[#ff4f00]/10 text-[#ff4f00] border border-[#ff4f00]/30"
                                        }`}>
                                          x{item.quantity}
                                        </span>
                                        {productUrl ? (
                                          <a
                                            href={productUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) => e.stopPropagation()}
                                            className="font-bold text-gray-900 hover:text-[#ff4f00] hover:underline text-xs truncate max-w-[220px] inline-flex items-center gap-1 group"
                                            title={`Ouvrir la fiche produit pour ${mainName}`}
                                          >
                                            <span>
                                              {isDonation && "❤️ "}
                                              {isTombola && "🎟️ "}
                                              {mainName}
                                            </span>
                                            <span className="text-[10px] text-gray-400 group-hover:text-[#ff4f00]">↗</span>
                                          </a>
                                        ) : (
                                          <span className="font-bold text-gray-900 text-xs truncate max-w-[220px]" title={mainName}>
                                            {isDonation && "❤️ "}
                                            {isTombola && "🎟️ "}
                                            {mainName}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                                {o.items && o.items.length > 3 && (
                                  <div className="text-[#ff4f00] font-bold text-[10px] mt-1 pl-1">
                                    + {o.items.length - 3} autre(s) article(s)...
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-4 min-w-[180px]">
                            {tombolaInfo ? (
                              <span className="block font-semibold text-amber-800 text-xs">
                                Billet virtuel 🎟️
                              </span>
                            ) : (
                              <div className="space-y-1">
                                <span className="block font-semibold text-gray-900 text-xs">
                                  {o.shippingMethod === "pickup" ? "Retrait Atelier 📅" : o.shippingMethod === "denmark" ? "Danemark 🇩🇰" : (o.shippingMethod === "relay" ? "Mondial Relay 📦" : "Colissimo Domicile 🚚")}
                                </span>
                                {o.relayDetails && (
                                  <span className="block text-[10px] text-gray-500 font-medium">
                                    {o.relayDetails.name} ({o.relayDetails.zip})
                                  </span>
                                )}
                                {o.shippingMethod === "pickup" && (
                                  <div className="mt-0.5">
                                    <span className={`block text-[10px] font-bold ${
                                      o.pickupStatus === "confirmed" ? "text-emerald-700" :
                                      o.pickupStatus === "proposed" ? "text-yellow-700" :
                                      "text-orange-700"
                                    }`}>
                                      Créneau : {formatPickupSlot(o.pickupSlotConfirmed || o.pickupSlotRequested)}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4 font-black text-gray-950 whitespace-nowrap text-right font-mono text-sm">
                            {o.total.toFixed(2)}€
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                              o.status === "attente_impression" ? "bg-amber-100 text-amber-900 border-amber-300" :
                              o.status === "impression" ? "bg-blue-100 text-blue-900 border-blue-300 animate-pulse" :
                              o.status === "emballe" ? "bg-purple-100 text-purple-900 border-purple-300" :
                              "bg-emerald-100 text-emerald-900 border-emerald-300"
                            }`}>
                              {getStatusLabel(o.status)}
                            </span>
                          </td>
                          <td className="px-4 py-4 pr-6 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleRequestReview(o)}
                                disabled={requestReviewLoading === o.id}
                                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                                  (o as any).reviewRequestedAt
                                    ? "bg-purple-100 text-purple-900 border-purple-300"
                                    : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100"
                                }`}
                                title={(o as any).reviewRequestedAt ? "Relance avis déjà envoyée le " + new Date((o as any).reviewRequestedAt).toLocaleDateString("fr-FR") : "Envoyer un e-mail de relance d'avis client"}
                              >
                                <span>⭐️</span>
                                <span>
                                  {requestReviewLoading === o.id
                                    ? "Envoi..."
                                    : (o as any).reviewRequestedAt
                                    ? "Relancé ✓"
                                    : "Relancer Avis"}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleArchive(o.id, Boolean(o.archived))}
                                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                                  o.archived
                                    ? "bg-purple-100 text-purple-900 border-purple-300 hover:bg-purple-200"
                                    : "bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200 hover:text-black"
                                }`}
                                title={o.archived ? "Désarchiver la commande" : "Archiver la commande"}
                              >
                                {o.archived ? "📥 Désarchiver" : "📦 Archiver"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

{/* Order Details Modal Popup */}
      {selectedOrder && (
        <div 
          onClick={() => setSelectedOrder(null)}
          className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
        >
          <div 
            className="relative w-full max-w-6xl max-h-[90vh] flex flex-col bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-2xl animate-fade-in text-gray-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 border-b border-gray-200 bg-gray-50/90">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[10px] uppercase font-black tracking-widest text-[#ff4f00] bg-[#ff4f00]/10 border border-[#ff4f00]/30 px-2.5 py-0.5 rounded-md">
                    Détails Commande
                  </span>
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                    selectedOrder.status === "attente_impression" ? "bg-amber-100 text-amber-900 border-amber-300" :
                    selectedOrder.status === "impression" ? "bg-blue-100 text-blue-900 border-blue-300" :
                    selectedOrder.status === "emballe" ? "bg-purple-100 text-purple-900 border-purple-300" :
                    selectedOrder.status === "expedie" ? "bg-emerald-100 text-emerald-900 border-emerald-300" :
                    selectedOrder.status === "livre" ? "bg-teal-100 text-teal-900 border-teal-300" :
                    "bg-gray-100 text-gray-800 border-gray-300"
                  }`}>
                    {selectedOrder.status === "attente_impression" ? "⏳ En attente" :
                     selectedOrder.status === "impression" ? "🛠️ En cours d'impression" :
                     selectedOrder.status === "emballe" ? "📦 Emballée" :
                     selectedOrder.status === "expedie" ? "🚚 Expédiée" :
                     selectedOrder.status === "livre" ? "✅ Livrée" : selectedOrder.status}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black font-antonio text-gray-950 tracking-wide">
                  COMMANDE {selectedOrder.id}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => printOrderPackingSlip(selectedOrder)}
                  className="px-3.5 py-2 rounded-xl bg-[#ff4f00] hover:bg-[#e04500] text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm cursor-pointer shrink-0"
                  title="Imprimer le bon de préparation de la commande"
                >
                  <span>🖨️</span>
                  <span>Imprimer Bon de Commande</span>
                </button>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-200/80 hover:bg-gray-300 text-gray-600 hover:text-gray-950 transition-colors cursor-pointer shrink-0 font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Content - Scrollable 2-Column Ergonomic Workspace */}
            <div className="p-5 sm:p-6 space-y-5 flex-1 overflow-y-auto bg-[#FAF9F6]/60">
              
              {/* Top Sub-banner Info : Date + Indicateur lisible Retrait / Expédition */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600 bg-white border border-gray-200 rounded-2xl px-4 py-3 shadow-2xs">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                  <span>
                    Passée le <strong className="text-gray-950 font-bold">{new Date(selectedOrder.createdAt).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}</strong>
                  </span>
                </div>

                {selectedOrder.shippingMethod === "pickup" ? (
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-extrabold text-xs shadow-2xs">
                    <Store className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>RETRAIT DOMICILE / ATELIER — Comines (59560)</span>
                  </div>
                ) : selectedOrder.shippingMethod === "relay" ? (
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 font-extrabold text-xs shadow-2xs">
                    <Package className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>EXPÉDITION — Point Relais Mondial Relay</span>
                  </div>
                ) : selectedOrder.shippingMethod === "denmark" ? (
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 font-extrabold text-xs shadow-2xs">
                    <Truck className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>EXPÉDITION — International Danemark 🇩🇰</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-950 font-extrabold text-xs shadow-2xs">
                    <Truck className="w-4 h-4 text-[#ff4f00] shrink-0" />
                    <span>EXPÉDITION — Colissimo Domicile</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* RIGHT SIDEBAR ON DESKTOP: CLIENT & LIVRAISON */}
              <div className="lg:col-span-5 lg:order-2 space-y-5">
              {/* CARD 1: CLIENT & LIVRAISON (GROUPED) */}
              <div className="bg-white border border-gray-200 rounded-2xl p-4.5 space-y-4 shadow-xs">
                <div className="text-[11px] font-black uppercase tracking-wider text-gray-700 flex items-center gap-2 border-b border-gray-100 pb-2">
                  <span>👤</span>
                  <span>Informations Client & Expédition</span>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {/* Left: Customer Info */}
                  <div className="space-y-2 bg-gray-50 border border-gray-200 rounded-xl p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-extrabold tracking-wider text-gray-500 block">
                        Contact Client
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {/* Customer Name */}
                      <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-white border border-gray-200/80 shadow-2xs">
                        <div className="min-w-0 flex-1">
                          <span className="text-[9px] uppercase font-extrabold tracking-wider text-gray-500 block">
                            Nom du client
                          </span>
                          <span className="text-xs font-extrabold text-gray-900 truncate block select-all">
                            {selectedOrder.customerName || "Non renseigné"}
                          </span>
                        </div>
                        {selectedOrder.customerName && (
                          <button
                            type="button"
                            onClick={() => handleCopyField("contact_name", selectedOrder.customerName!)}
                            className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                              copiedFieldKey === "contact_name"
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                : "bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-black"
                            }`}
                            title="Copier le nom"
                          >
                            {copiedFieldKey === "contact_name" ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Copié !</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3 text-gray-400" />
                                <span>Copier</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {/* Customer Email */}
                      <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-white border border-gray-200/80 shadow-2xs">
                        <div className="min-w-0 flex-1">
                          <span className="text-[9px] uppercase font-extrabold tracking-wider text-gray-500 block">
                            Email
                          </span>
                          <span className="text-xs font-mono font-medium text-gray-900 truncate block select-all">
                            {selectedOrder.email}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyField("contact_email", selectedOrder.email)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                            copiedFieldKey === "contact_email"
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : "bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-black"
                          }`}
                          title="Copier l'email"
                        >
                          {copiedFieldKey === "contact_email" ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>Copié !</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 text-gray-400" />
                              <span>Copier</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Customer Phone */}
                      {selectedOrder.customerPhone ? (
                        <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-white border border-gray-200/80 shadow-2xs">
                          <div className="min-w-0 flex-1">
                            <span className="text-[9px] uppercase font-extrabold tracking-wider text-gray-500 block">
                              Téléphone
                            </span>
                            <span className="text-xs font-mono font-medium text-gray-900 truncate block select-all">
                              {selectedOrder.customerPhone}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyField("contact_phone", selectedOrder.customerPhone!)}
                            className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                              copiedFieldKey === "contact_phone"
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                : "bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-black"
                            }`}
                            title="Copier le téléphone"
                          >
                            {copiedFieldKey === "contact_phone" ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Copié !</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3 text-gray-400" />
                                <span>Copier</span>
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="text-[11px] text-gray-400 italic px-2 py-1">
                          Pas de numéro de téléphone renseigné
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Shipping Address / Pickup details */}
                  <div className="space-y-2 bg-gray-50 border border-gray-200 rounded-xl p-3.5">
                    {selectedOrder.shippingMethod !== "pickup" ? (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] uppercase font-extrabold tracking-wider text-gray-500 block">
                            Adresse de Livraison
                          </span>
                          <div className="flex items-center gap-2">
                            {selectedOrder.shippingAddress && (
                              <button
                                type="button"
                                onClick={() => handleCopyField("addr_full", selectedOrder.shippingAddress!)}
                                className={`text-[10px] font-bold px-2 py-0.5 rounded transition-all flex items-center gap-1 cursor-pointer select-none ${
                                  copiedFieldKey === "addr_full"
                                    ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                    : "bg-white border border-gray-200 text-gray-700 hover:border-gray-400 shadow-2xs"
                                }`}
                                title="Copier l'adresse complète"
                              >
                                {copiedFieldKey === "addr_full" ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span>Adresse copiée !</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3 text-gray-400" />
                                    <span>Copier tout</span>
                                  </>
                                )}
                              </button>
                            )}
                            {editingAddress !== selectedOrder.id && (
                              <button
                                onClick={() => {
                                  setEditingAddress(selectedOrder.id);
                                  setEditingAddressInput(selectedOrder.shippingAddress || "");
                                }}
                                className="text-[10px] font-bold text-amber-700 hover:text-amber-800 transition-colors uppercase tracking-wider flex items-center gap-1 cursor-pointer select-none"
                              >
                                ✏️ {selectedOrder.shippingAddress ? "Modifier" : "Saisir"}
                              </button>
                            )}
                          </div>
                        </div>

                        {editingAddress === selectedOrder.id ? (
                          <div className="space-y-2 font-sans mt-2">
                            <textarea
                              rows={3}
                              value={editingAddressInput}
                              onChange={(e) => setEditingAddressInput(e.target.value)}
                              placeholder="Ex: Laura De Poppe&#10;15 Rue de l'Aurore&#10;4520 Wanze&#10;Belgique"
                              className="w-full bg-white border border-gray-300 rounded-xl p-2.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#ff4f00] focus:ring-1 focus:ring-[#ff4f00]"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                onClick={handleSaveAddress}
                                disabled={savingAddressLoading}
                                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs transition-colors cursor-pointer"
                              >
                                {savingAddressLoading ? "Enregistrement..." : "💾 Enregistrer"}
                              </button>
                              <button
                                onClick={() => setEditingAddress(null)}
                                className="px-3 py-1 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold text-xs transition-colors cursor-pointer"
                              >
                                Annuler
                              </button>
                            </div>
                          </div>
                        ) : selectedOrder.shippingAddress ? (
                          (() => {
                            let parsed = parseShippingAddress(selectedOrder.shippingAddress, selectedOrder.customerName);
                            if (selectedOrder.shippingMethod === "relay" && selectedOrder.relayDetails) {
                              parsed = {
                                name: selectedOrder.customerName || parsed.name,
                                street: [selectedOrder.relayDetails.name, selectedOrder.relayDetails.address].filter(Boolean).join(" - "),
                                zip: selectedOrder.relayDetails.zip || parsed.zip,
                                city: selectedOrder.relayDetails.city || parsed.city,
                                country: "France",
                              };
                            }

                            return (
                              <div className="space-y-1.5">
                                {/* Nom Destinataire */}
                                <div className="flex items-start justify-between gap-2 p-2 rounded-lg bg-white border border-gray-200/80 shadow-2xs">
                                  <div className="min-w-0 flex-1">
                                    <span className="text-[9px] uppercase font-extrabold tracking-wider text-gray-500 block">
                                      Nom / Destinataire
                                    </span>
                                    <span className="text-xs font-extrabold text-gray-900 break-words whitespace-normal leading-snug block select-all">
                                      {parsed.name || selectedOrder.customerName || "—"}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyField("addr_name", parsed.name || selectedOrder.customerName || "")}
                                    className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                                      copiedFieldKey === "addr_name"
                                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                        : "bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-black"
                                    }`}
                                    title="Copier le nom"
                                  >
                                    {copiedFieldKey === "addr_name" ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-600" />
                                        <span>Copié !</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3 text-gray-400" />
                                        <span>Copier</span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                {/* Adresse / Rue (non tronquée) */}
                                <div className="flex items-start justify-between gap-2 p-2 rounded-lg bg-white border border-gray-200/80 shadow-2xs">
                                  <div className="min-w-0 flex-1">
                                    <span className="text-[9px] uppercase font-extrabold tracking-wider text-gray-500 block">
                                      Adresse
                                    </span>
                                    <span className="text-xs font-semibold text-gray-900 break-words whitespace-normal leading-snug block select-all">
                                      {parsed.street || "—"}
                                    </span>
                                  </div>
                                  {parsed.street && (
                                    <button
                                      type="button"
                                      onClick={() => handleCopyField("addr_street", parsed.street)}
                                      className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                                        copiedFieldKey === "addr_street"
                                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                          : "bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-black"
                                      }`}
                                      title="Copier l'adresse"
                                    >
                                      {copiedFieldKey === "addr_street" ? (
                                        <>
                                          <Check className="w-3 h-3 text-emerald-600" />
                                          <span>Copié !</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3 text-gray-400" />
                                          <span>Copier</span>
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>

                                {/* Code Postal & Ville (two columns with copy on each!) */}
                                <div className="grid grid-cols-2 gap-1.5">
                                  {/* Code Postal */}
                                  <div className="flex items-center justify-between gap-1 p-1.5 rounded-lg bg-white border border-gray-200/80 shadow-2xs">
                                    <div className="min-w-0 flex-1">
                                      <span className="text-[9px] uppercase font-extrabold tracking-wider text-gray-500 block">
                                        Code Postal
                                      </span>
                                      <span className="text-xs font-mono font-bold text-gray-900 truncate block select-all">
                                        {parsed.zip || "—"}
                                      </span>
                                    </div>
                                    {parsed.zip && (
                                      <button
                                        type="button"
                                        onClick={() => handleCopyField("addr_zip", parsed.zip)}
                                        className={`px-1.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                                          copiedFieldKey === "addr_zip"
                                            ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                            : "bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-black"
                                        }`}
                                        title="Copier le code postal"
                                      >
                                        {copiedFieldKey === "addr_zip" ? (
                                          <Check className="w-3 h-3 text-emerald-600" />
                                        ) : (
                                          <Copy className="w-3 h-3 text-gray-400" />
                                        )}
                                      </button>
                                    )}
                                  </div>

                                  {/* Ville */}
                                  <div className="flex items-center justify-between gap-1 p-1.5 rounded-lg bg-white border border-gray-200/80 shadow-2xs">
                                    <div className="min-w-0 flex-1">
                                      <span className="text-[9px] uppercase font-extrabold tracking-wider text-gray-500 block">
                                        Ville
                                      </span>
                                      <span className="text-xs font-bold text-gray-900 truncate block select-all">
                                        {parsed.city || "—"}
                                      </span>
                                    </div>
                                    {parsed.city && (
                                      <button
                                        type="button"
                                        onClick={() => handleCopyField("addr_city", parsed.city)}
                                        className={`px-1.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                                          copiedFieldKey === "addr_city"
                                            ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                            : "bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-black"
                                        }`}
                                        title="Copier la ville"
                                      >
                                        {copiedFieldKey === "addr_city" ? (
                                          <Check className="w-3 h-3 text-emerald-600" />
                                        ) : (
                                          <Copy className="w-3 h-3 text-gray-400" />
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {parsed.country && (
                                  <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-white border border-gray-200/80 shadow-2xs">
                                    <div className="min-w-0 flex-1">
                                      <span className="text-[9px] uppercase font-extrabold tracking-wider text-gray-500 block">
                                        Pays
                                      </span>
                                      <span className="text-xs font-medium text-gray-800 truncate block select-all">
                                        {parsed.country}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyField("addr_country", parsed.country)}
                                      className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                                        copiedFieldKey === "addr_country"
                                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                          : "bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-black"
                                      }`}
                                      title="Copier le pays"
                                    >
                                      {copiedFieldKey === "addr_country" ? (
                                        <>
                                          <Check className="w-3 h-3 text-emerald-600" />
                                          <span>Copié !</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3 text-gray-400" />
                                          <span>Copier</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })()
                        ) : (
                          <div className="text-xs text-amber-800 font-semibold bg-amber-50 border border-amber-200 rounded-lg p-2 mt-1">
                            ⚠️ Adresse non renseignée
                          </div>
                        )}

                        {/* Adresse de Facturation (utile surtout pour Point Relais) */}
                        {(selectedOrder.shippingMethod === "relay" || billingAddress || loadingBillingAddress) && (
                          <div className="pt-2.5 mt-2.5 border-t border-gray-200 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase font-extrabold tracking-wider text-gray-500">
                                Adresse de Facturation
                              </span>
                              {billingAddress && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyField("billing_addr", billingAddress)}
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded transition-all flex items-center gap-1 cursor-pointer ${
                                    copiedFieldKey === "billing_addr"
                                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                      : "bg-white border border-gray-200 text-gray-700 hover:border-gray-400 shadow-2xs"
                                  }`}
                                >
                                  {copiedFieldKey === "billing_addr" ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-600" />
                                      <span>Copié !</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3 text-gray-400" />
                                      <span>Copier</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                            {loadingBillingAddress ? (
                              <div className="text-[11px] text-gray-400 italic bg-white border border-gray-200/80 rounded-lg p-2">
                                Récupération depuis Stripe...
                              </div>
                            ) : billingAddress ? (
                              <div className="text-xs font-medium text-gray-900 bg-white border border-gray-200/80 rounded-lg p-2.5 whitespace-pre-line break-words leading-relaxed select-all shadow-2xs">
                                {billingAddress}
                              </div>
                            ) : (
                              <div className="text-[11px] text-gray-400 italic bg-white border border-gray-200/80 rounded-lg p-2">
                                Adresse de facturation non disponible sur cette session Stripe.
                              </div>
                            )}
                          </div>
                        )}

                        {/* Tracking Number badge */}
                        {selectedOrder.trackingNumber && (
                          <div className="pt-2.5 mt-2.5 border-t border-gray-200 flex items-center justify-between gap-2">
                            <span className="text-[10px] uppercase font-bold text-gray-600">Suivi Colis :</span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-gray-900 bg-white border border-gray-200 px-2 py-0.5 rounded select-all shadow-xs">
                                {selectedOrder.trackingNumber}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyField("tracking_num", selectedOrder.trackingNumber!)}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                  copiedFieldKey === "tracking_num"
                                    ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                    : "bg-white border border-gray-200 text-gray-700 hover:border-gray-400"
                                }`}
                                title="Copier le numéro de suivi"
                              >
                                {copiedFieldKey === "tracking_num" ? "Copié !" : "Copier"}
                              </button>
                              <a
                                href={selectedOrder.shippingMethod === "relay" 
                                  ? `https://www.mondialrelay.fr/suivi-de-colis?numeroColis=${selectedOrder.trackingNumber}`
                                  : `https://www.laposte.fr/outils/suivre-un-envoi?code=${selectedOrder.trackingNumber}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] font-bold text-[#ff4f00] hover:underline"
                              >
                                Suivre ↗
                              </a>
                            </div>
                          </div>
                        )}

                        {/* Génération d'étiquette Sendcloud en 2 clics */}
                        <SendcloudLabelPanel
                          orderId={selectedOrder.id}
                          shippingMethod={selectedOrder.shippingMethod}
                          existingTrackingNumber={selectedOrder.trackingNumber}
                          onLabelCreated={({ trackingNumber, markAsShipped }) => {
                            refreshStoredLabels();
                            setSelectedOrder((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    trackingNumber: trackingNumber || prev.trackingNumber,
                                    status: markAsShipped ? "expedie" : prev.status,
                                  }
                                : null
                            );
                            setOrders((prev) =>
                              prev.map((o) =>
                                o.id === selectedOrder.id
                                  ? {
                                      ...o,
                                      trackingNumber: trackingNumber || o.trackingNumber,
                                      status: markAsShipped ? "expedie" : o.status,
                                    }
                                  : o
                              )
                            );
                          }}
                        />
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <span className="text-[10px] uppercase font-extrabold tracking-wider text-gray-500 block">Retrait Atelier (Click & Collect)</span>
                        <div className="text-xs text-gray-600">
                          Créneau souhaité : <strong className="text-gray-950 font-bold">{formatPickupSlot(selectedOrder.pickupSlotConfirmed || selectedOrder.pickupSlotRequested)}</strong>
                        </div>
                        <div className="text-xs text-gray-600">
                          Statut : <strong className="text-gray-950 font-bold">{
                            selectedOrder.pickupStatus === "confirmed" ? "Validé ✓" :
                            selectedOrder.pickupStatus === "proposed" ? "Alternative proposée" :
                            "En attente"
                          }</strong>
                        </div>

                        {selectedOrder.pickupStatus !== "confirmed" && (
                          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center pt-2 border-t border-gray-200" onClick={(e) => e.stopPropagation()}>
                            {selectedOrder.pickupSlotRequested && (
                              <button
                                onClick={() => handleConfirmPickupSlot(selectedOrder.id, selectedOrder.pickupSlotRequested!)}
                                disabled={pickupLoading === selectedOrder.id}
                                className="px-3 py-1 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-600 hover:text-white font-bold text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                              >
                                {pickupLoading === selectedOrder.id ? "Validation..." : "Valider ✓"}
                              </button>
                            )}
                            <div className="flex gap-1.5 items-center">
                              <input
                                type="datetime-local"
                                value={proposingSlots[selectedOrder.id] || ""}
                                onChange={(e) => setProposingSlots(prev => ({ ...prev, [selectedOrder.id]: e.target.value }))}
                                className="bg-white border border-gray-300 rounded px-2 py-1 text-xs text-gray-900 focus:outline-none focus:border-[#005cff] cursor-pointer"
                              />
                              <button
                                onClick={() => handleProposeAlternativeSlot(selectedOrder.id)}
                                disabled={pickupLoading === selectedOrder.id || !proposingSlots[selectedOrder.id]}
                                className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 font-bold text-xs text-white transition-colors cursor-pointer"
                              >
                                Proposer 📅
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              </div>

              {/* LEFT MAIN COLUMN ON DESKTOP: ARTICLES COMMANDÉS & OPTIONS 3D */}
              <div className="lg:col-span-7 lg:order-1 space-y-5">
              {/* CARD 2: ARTICLES COMMANDÉS & OPTIONS 3D */}
              <div className="bg-white border border-gray-200 rounded-2xl p-4.5 space-y-3.5 shadow-xs">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <div className="text-[11px] font-black uppercase tracking-wider text-gray-700 flex items-center gap-2">
                    <span>📦</span>
                    <span>Articles Commandés ({selectedOrder.items?.reduce((acc, i) => acc + (i.quantity || 1), 0) || 0})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedOrder.stripeSession?.startsWith("cs_") && (
                      <button
                        type="button"
                        onClick={handleResyncStripeItems}
                        disabled={resyncingStripe}
                        title="Récupérer la liste complète des articles depuis Stripe"
                        className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 disabled:opacity-50 text-[10px] font-bold text-zinc-700 border border-zinc-200 transition-colors cursor-pointer"
                      >
                        {resyncingStripe ? "Sync Stripe..." : "↻ Resync Stripe"}
                      </button>
                    )}
                    <span className="text-xs font-semibold text-gray-500 font-mono">
                      {selectedOrder.items?.length || 0} produit(s)
                    </span>
                  </div>
                </div>

                {/* Items Container */}
                {(() => {
                  const modalTombolaInfo = selectedOrder ? getTombolaOrderDetails(selectedOrder) : null;

                  if (modalTombolaInfo) {
                    return (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-bold text-amber-900 text-sm">
                            <span className="text-xl">🎟️</span>
                            <span>Ticket{modalTombolaInfo.totalTickets > 1 ? "s" : ""} Tombola Spoolio</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-amber-200">
                          <span className="text-xs text-amber-900 font-bold mr-1">Cases choisies :</span>
                          {modalTombolaInfo.cases.map((cNum, cIdx) => (
                            <span key={cIdx} className="bg-amber-100 border border-amber-300 text-amber-900 font-mono font-bold text-xs px-2.5 py-1 rounded-lg">
                              {cNum}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-2.5">
                      {(selectedOrder.items || []).map((item, idx) => {
                        const { mainName, options } = parseItemName(item.name);
                        const isDonation = mainName.toLowerCase().includes("don de soutien");
                        const isTombola = mainName.toLowerCase().includes("tombola") || mainName.toLowerCase().includes("ticket");
                        const unitPrice = item.price ? parseFloat(String(item.price)) : null;
                        const totalPrice = unitPrice ? unitPrice * item.quantity : null;
                        const { url: productUrl, image: productImage } = resolveOrderItemProduct(item, mainName);
                        const isCustomClicker = Boolean(
                          (item as any)._configUrl ||
                          (item as any).configUrl ||
                          item.name.includes("_configUrl:") ||
                          mainName.toLowerCase().includes("clicker mécanique sur-mesure")
                        );

                        return (
                          <div 
                            key={idx} 
                            className="bg-gray-50 border border-gray-200 hover:border-gray-300 transition-all rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 shadow-xs w-full overflow-hidden"
                          >
                            <div className="flex items-start gap-3 min-w-0 flex-1 w-full">
                              <div className={`mt-0.5 inline-flex items-center justify-center font-mono font-black text-xs px-2.5 py-1 rounded-xl shrink-0 ${
                                isDonation 
                                  ? "bg-rose-100 text-rose-800 border border-rose-300"
                                  : isTombola
                                  ? "bg-amber-100 text-amber-900 border border-amber-300"
                                  : "bg-[#ff4f00]/10 text-[#ff4f00] border border-[#ff4f00]/30"
                              }`}>
                                x{item.quantity}
                              </div>

                              {/* Miniature photo produit */}
                              {productImage ? (
                                productUrl ? (
                                  <a
                                    href={productUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="w-14 h-14 rounded-xl overflow-hidden bg-white border border-gray-200 hover:border-[#ff4f00] transition-colors shrink-0 shadow-2xs block"
                                    title={`Voir ${mainName} sur le site`}
                                  >
                                    <img
                                      src={productImage}
                                      alt={mainName}
                                      className="w-full h-full object-cover"
                                      loading="lazy"
                                    />
                                  </a>
                                ) : (
                                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-white border border-gray-200 shrink-0 shadow-2xs">
                                    <img
                                      src={productImage}
                                      alt={mainName}
                                      className="w-full h-full object-cover"
                                      loading="lazy"
                                    />
                                  </div>
                                )
                              ) : (
                                <div className="w-14 h-14 rounded-xl bg-white border border-gray-200 shrink-0 flex items-center justify-center text-xl select-none shadow-2xs">
                                  {isDonation ? "❤️" : isTombola ? "🎟️" : isCustomClicker ? "⌨️" : "📦"}
                                </div>
                              )}

                              <div className="space-y-1.5 min-w-0 flex-1 w-full">
                                <div className="text-sm font-extrabold text-gray-900 flex items-center gap-1.5 flex-wrap">
                                  {productUrl ? (
                                    <a
                                      href={productUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="hover:text-[#ff4f00] hover:underline transition-colors inline-flex items-center gap-1.5 group text-gray-950 font-bold"
                                      title="Ouvrir la fiche produit sur le site"
                                    >
                                      <span>{mainName}</span>
                                      <ExternalLink className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#ff4f00] transition-colors shrink-0" />
                                    </a>
                                  ) : (
                                    <span className="text-gray-950 font-bold">{mainName}</span>
                                  )}

                                  {isCustomClicker && productUrl && (
                                    <a
                                      href={productUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#ff4f00] hover:bg-[#e04500] text-white shadow-2xs transition-all cursor-pointer ml-1"
                                      title="Ouvrir la configuration 3D interactive conçue par le client"
                                    >
                                      <span>🎮 3D Config ↗</span>
                                    </a>
                                  )}
                                </div>

                                {options.length > 0 ? (
                                  <OrderItemOptionsViewer options={options} isLight={true} />
                                ) : !((item as any).isPack || (item as any).packComponents) ? (
                                  <div className="text-[11px] text-gray-500 italic font-medium">Article standard</div>
                                ) : null}

                                {/* PACK PREPARATION CHECKLIST */}
                                {Boolean((item as any).isPack || (item as any).packComponents) && (
                                  <div className="mt-2 p-3 rounded-xl bg-orange-50/80 border border-orange-200 space-y-1.5">
                                    <div className="text-[10px] font-black uppercase tracking-wider text-orange-950 flex items-center gap-1.5">
                                      <span>📦</span>
                                      <span>Contenu du coffret à préparer :</span>
                                    </div>
                                    {(item as any).packComponents && (item as any).packComponents.length > 0 ? (
                                      <div className="space-y-1.5 pt-0.5">
                                        {(item as any).packComponents.map((c: any, cIdx: number) => (
                                          <label key={cIdx} className="flex items-center gap-2 text-xs text-zinc-900 cursor-pointer select-none hover:text-black">
                                            <input type="checkbox" className="w-3.5 h-3.5 rounded border-zinc-300 text-[#ff4f00] focus:ring-[#ff4f00]" />
                                            <span className="font-mono font-bold text-[#ff4f00]">x{(c.quantity || 1) * item.quantity}</span>
                                            <span className="font-semibold">{c.name}</span>
                                            {c.variant && <span className="text-[11px] text-zinc-500 font-normal">({c.variant})</span>}
                                          </label>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="text-[11px] text-zinc-600 italic">
                                        Composition enregistrée dans la commande.
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {totalPrice !== null && (
                              <div className="text-right shrink-0 border-t sm:border-t-0 border-gray-200 pt-2 sm:pt-0">
                                <div className="text-sm font-black font-mono text-gray-950">
                                  {totalPrice.toFixed(2)}€
                                </div>
                                {item.quantity > 1 && (
                                  <div className="text-[10px] text-gray-500 font-mono font-medium">
                                    ({unitPrice?.toFixed(2)}€ / un.)
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Total & Shipping Pricing Summary Strip */}
                {(() => {
                  const isShippingLineItem = (name?: string) =>
                    String(name || "").toLowerCase().trim().startsWith("frais de livraison");

                  let shippingFromItems: number | null = null;
                  const itemsSubtotal = (selectedOrder.items || []).reduce((acc, item) => {
                    const price = item.price ? parseFloat(String(item.price)) : 0;
                    const lineTotal = price * (item.quantity || 1);
                    if (isShippingLineItem(item.name)) {
                      shippingFromItems = (shippingFromItems ?? 0) + lineTotal;
                      return acc;
                    }
                    return acc + lineTotal;
                  }, 0);

                  const effectiveShipping =
                    shippingFromItems !== null ? shippingFromItems : (selectedOrder.shippingCost || 0);
                  const expectedTotal = itemsSubtotal + effectiveShipping;
                  const diff = expectedTotal - selectedOrder.total;
                  const hasDiscount = diff > 0.05;
                  const promoCodeUsed = (selectedOrder.items || []).find(
                    (it) => Boolean(it.promoCode)
                  )?.promoCode;

                  return (
                    <div className="bg-gray-100/80 border border-gray-200 rounded-xl p-3.5 mt-2 space-y-2">
                      {hasDiscount && (
                        <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-emerald-800 font-bold border-b border-gray-200 pb-2">
                          <span className="flex items-center gap-2 flex-wrap">
                            <span>🎁 Réduction / Code promo / Fidélité appliqué :</span>
                            {promoCodeUsed && (
                              <span className="font-mono text-[11px] font-black uppercase bg-emerald-100 text-emerald-900 border border-emerald-300 px-2 py-0.5 rounded-md">
                                {promoCodeUsed}
                              </span>
                            )}
                          </span>
                          <span className="font-mono font-black">-{diff.toFixed(2)}€</span>
                        </div>
                      )}
                      <div className="flex flex-wrap justify-between items-center text-xs text-gray-600 gap-2">
                        <div>
                          Sous-total articles : <strong className="text-gray-950 font-bold">{itemsSubtotal.toFixed(2)}€</strong> &nbsp;•&nbsp; Livraison : <strong className="text-gray-950 font-bold">{effectiveShipping === 0 ? "Offerte" : `${effectiveShipping.toFixed(2)}€`}</strong>
                        </div>
                        <div className="text-right flex items-center gap-2">
                          <span className="text-xs uppercase font-extrabold text-gray-700">Total Net Payé :</span>
                          <span className="text-lg font-black font-mono text-[#ff4f00]">{selectedOrder.total.toFixed(2)}€</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* CARD 3: ACTIONS & WORKFLOW CENTER */}
              <div className="bg-white border border-gray-200 rounded-2xl p-4.5 space-y-3.5 shadow-xs">
                <div className="text-[11px] font-black uppercase tracking-wider text-gray-700 flex items-center gap-2 border-b border-gray-100 pb-2">
                  <span>⚡</span>
                  <span>Centre d'Actions & Communication Client</span>
                </div>

                {/* Row 1: Workflow status dropdown */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 border border-gray-200 rounded-xl p-3" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-gray-800">Statut de la commande :</span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={selectedOrder.status}
                      disabled={statusChangeLoading === selectedOrder.id}
                      onChange={(e) => {
                        const nextStatus = e.target.value;
                        if (nextStatus === "expedie" && selectedOrder.shippingMethod !== "pickup") {
                          const trackNum = prompt("Saisissez le numéro de suivi du colis (Mondial Relay / Colissimo) ou laissez vide :");
                          if (trackNum === null) return;
                          handleUpdateStatus(selectedOrder.id, nextStatus, trackNum.trim());
                        } else {
                          handleUpdateStatus(selectedOrder.id, nextStatus);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-gray-900 font-bold text-xs outline-none focus:border-[#ff4f00] cursor-pointer shadow-xs disabled:opacity-60"
                    >
                      <option value="attente_impression">En attente</option>
                      <option value="impression">En cours d&apos;impression</option>
                      <option value="emballe">Emballée</option>
                      <option value="expedie">Expédiée</option>
                      <option value="livre">Livrée</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => handleToggleArchive(selectedOrder.id, Boolean(selectedOrder.archived))}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer border flex items-center gap-1.5 ${
                        selectedOrder.archived
                          ? "bg-purple-100 text-purple-800 border-purple-300 hover:bg-purple-200"
                          : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100 hover:text-gray-900 shadow-xs"
                      }`}
                    >
                      <span>{selectedOrder.archived ? "📥" : "📦"}</span>
                      <span>{selectedOrder.archived ? "Désarchiver" : "Archiver"}</span>
                    </button>
                  </div>
                </div>
              </div>
              </div>
              </div>
            </div>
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

