"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Sparkles, FolderTree, Layers, Tag, Check, Camera, Ruler, Package, Droplets } from "lucide-react";
import type { VariationsPackConfig } from "@/lib/variationsPack";
import { DEFAULT_WATERPROOF_OPTION, type WaterproofOptionConfig } from "@/lib/waterproofOption";
import { useAdminTheme } from "../../AdminThemeContext";
import WysiwygEditor from "@/components/WysiwygEditor";
import { parseNoiseLevel, formatNoiseLevelText } from "@/lib/sensoryUtils";
import { isVideoMedia, isYouTubeUrl, getYouTubeThumbnail } from "@/lib/mediaUtils";
import { computeSeoScore } from "@/lib/seoUtils";
import type { CatalogTaxonomyItem, SaveProductTaxonomyPayload } from "@/types/taxonomy";

const CATEGORIES = [
  "Accessoires & Petits Objets",
  "Animaux & Figurines",
  "Les Fidgets",
  "Geek & Gaming",
  "Jeux & Activités",
  "Les Gadgetoïds",
];

interface ProductData {
  id?: number;
  name: string;
  nameEn?: string;
  slug: string;
  shortDescription: string;
  shortDescriptionEn?: string;
  description: string;
  descriptionEn?: string;
  category: string;
  tags: string[];
  badge?: string;
  showOnHome?: boolean;
  homeOrder?: number | null;
  price: string;
  salePrice: string;
  productType: string;
  status: string;
  stock: number;
  metaTitle: string;
  metaTitleEn?: string;
  metaDescription: string;
  metaDescriptionEn?: string;
  showInSensoryCompass?: boolean;
  sensoryNoiseLevel?: string;
  sensorySize?: string;
  sensoryCategory?: string;
  sensoryProfiles?: string[];
  images: { id: number; src: string; alt: string }[];
  variations: { attribute: string; values: string; price: string }[];
  template?: "standard" | "hero";
  attributes?: {
    template?: "standard" | "hero";
    attributes: { name: string; options: string[]; controlType?: string; defaultOption?: string }[];
    variationPrices: { combination: Record<string, string>; price: string; imageSrc?: string }[];
    imageVariants?: Record<string, string>;
    technicalSpecs?: {
      dimensions?: string;
      weight?: string;
      material?: string;
      other?: string;
    };
  };
  technicalSpecs?: {
    dimensions?: string;
    weight?: string;
    material?: string;
    other?: string;
  };
  lastModified?: string;
  dateCreated?: string;
}

interface Props {
  productId: string;
  isNew: boolean;
}

function SectionCard({ title, icon, action, children, cardBg, border, textMain }: {
  title: string; icon: React.ReactNode; action?: React.ReactNode; children: React.ReactNode;
  cardBg: string; border: string; textMain: string;
}) {
  return (
    <div className={`${cardBg} border ${border} rounded-3xl p-6 flex flex-col gap-5 transition-colors`}>
      <div className={`flex items-center justify-between pb-4 border-b ${border}`}>
        <div className="flex items-center gap-3">
          <span className="text-[#ff4f00]">{icon}</span>
          <h2 className={`text-sm font-bold ${textMain} uppercase tracking-widest font-antonio`}>{title}</h2>
        </div>
        {action && <div>{action}</div>}
      </div>
      {children}
    </div>
  );
}

function InputField({ label, value, onChange, placeholder, type = "text", inputBg, border, textMain, textMuted }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
  inputBg: string; border: string; textMain: string; textMuted: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className={`text-xs font-semibold ${textMuted} uppercase tracking-wider`}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputBg} border ${border} rounded-xl px-4 py-2.5 text-sm ${textMain} placeholder-gray-400 focus:outline-none focus:border-[#2F3CD9]/50 transition-colors`}
      />
    </div>
  );
}

function TextareaField({ label, value, onChange, placeholder, rows = 4, inputBg, border, textMain, textMuted }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number;
  inputBg: string; border: string; textMain: string; textMuted: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className={`text-xs font-semibold ${textMuted} uppercase tracking-wider`}>{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className={`${inputBg} border ${border} rounded-xl px-4 py-2.5 text-sm ${textMain} placeholder-gray-400 focus:outline-none focus:border-[#2F3CD9]/50 transition-colors resize-none leading-relaxed`}
      />
    </div>
  );
}

export default function ProductFormClient({ productId, isNew }: Props) {
  const { cls, theme } = useAdminTheme();
  const router = useRouter();
  const [loadingProduct, setLoadingProduct] = useState<boolean>(!isNew);
  const [form, setForm] = useState<ProductData>({
    name: "",
    nameEn: "",
    slug: "",
    shortDescription: "",
    shortDescriptionEn: "",
    description: "",
    descriptionEn: "",
    category: "",
    tags: [],
    badge: "",
    showOnHome: false,
    homeOrder: null,
    price: "",
    salePrice: "",
    productType: "simple",
    status: "draft",
    stock: -1,
    metaTitle: "",
    metaTitleEn: "",
    metaDescription: "",
    metaDescriptionEn: "",
    images: [],
    variations: [],
    attributes: { attributes: [], variationPrices: [], imageVariants: {} },
    technicalSpecs: {
      dimensions: "",
      weight: "",
      material: "",
      other: "",
    },
  });
  const [template, setTemplate] = useState<"standard" | "hero">("standard");
  const [variationsPack, setVariationsPack] = useState<VariationsPackConfig>({
    enabled: false,
    price: 0,
    attributeName: "",
    label: "",
  });
  const [waterproofOption, setWaterproofOption] = useState<WaterproofOptionConfig>({
    enabled: false,
    extraPrice: DEFAULT_WATERPROOF_OPTION.extraPrice,
    standardDescription: "",
    waterproofDescription: "",
  });
  const [newTag, setNewTag] = useState("");
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lastModifiedDate, setLastModifiedDate] = useState<string | null>(null);
  const [activeImageDropdownIdx, setActiveImageDropdownIdx] = useState<number | null>(null);

  const formatLastModified = (dateVal: string | Date | null | undefined): string => {
    if (!dateVal) return "";
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return "";
      return d.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).replace(",", " à");
    } catch {
      return "";
    }
  };

  const slugify = (str: string): string => {
    if (!str) return "";
    return str
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
      .replace(/-+/g, "-");
  };

  // Predefined attributes & dynamic categories states
  const [predefinedAttributes, setPredefinedAttributes] = useState<{ id: number; name: string; values: string; controlType?: string }[]>([]);
  const [dynamicCategories, setDynamicCategories] = useState<{ id: number; name: string }[]>([]);
  const [taxonomyV2Payload, setTaxonomyV2Payload] = useState<SaveProductTaxonomyPayload | null>(null);

  // Spoolio V2.1 Architecture States
  const [v2Taxonomies, setV2Taxonomies] = useState<CatalogTaxonomyItem[]>([]);
  const [selectedUniverseId, setSelectedUniverseId] = useState<number | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<number[]>([]);

  useEffect(() => {
    const fetchPredefined = async () => {
      try {
        const res = await fetch("/api/admin/attributes");
        if (res.ok) {
          const data = await res.json();
          setPredefinedAttributes(data.attributes || []);
        }
      } catch (e) {
        console.error("Failed to load preset attributes:", e);
      }
    };

    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/admin/categories");
        if (res.ok) {
          const data = await res.json();
          setDynamicCategories(data.categories || []);
        }
      } catch (e) {
        console.error("Failed to load dynamic categories:", e);
      }
    };

    const fetchProductDetails = async () => {
      if (isNew) return;
      try {
        const res = await fetch(`/api/admin/products?id=${productId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.product) {
            const normalizedProduct = { ...data.product };
            if (normalizedProduct.attributes) {
              try {
                let attrData = typeof normalizedProduct.attributes === "string"
                  ? JSON.parse(normalizedProduct.attributes)
                  : normalizedProduct.attributes;
                
                const decodeHtml = (str: string) => {
                  if (!str) return "";
                  return str
                    .replace(/&#039;/g, "'")
                    .replace(/&#39;/g, "'")
                    .replace(/&amp;/g, "&")
                    .replace(/&lt;/g, "<")
                    .replace(/&gt;/g, ">")
                    .replace(/&quot;/g, '"')
                    .replace(/&nbsp;/g, " ");
                };

                // Convert flat WooCommerce attributes array to Spoolio V2 object structure
                if (attrData && Array.isArray(attrData)) {
                  attrData = {
                    attributes: attrData.map((a: any) => ({
                      name: decodeHtml(a.name || ""),
                      options: a.options || (a.values ? a.values.split(",").map((v: string) => v.trim()) : []),
                      controlType: a.controlType || "default",
                      defaultOption: a.defaultOption || a.photoOption || ""
                    })),
                    variationPrices: []
                  };
                } else {
                  // Standard Spoolio V2 object structure normalization
                  if (attrData && Array.isArray(attrData.attributes)) {
                    attrData.attributes = attrData.attributes.map((a: any) => ({
                      ...a,
                      name: decodeHtml(a.name),
                      defaultOption: a.defaultOption || a.photoOption || ""
                    }));
                  }

                  if (attrData && Array.isArray(attrData.variationPrices)) {
                    attrData.variationPrices = attrData.variationPrices.map((vp: any) => {
                      const normCombination: Record<string, string> = {};
                      Object.entries(vp.combination || {}).forEach(([key, val]) => {
                        normCombination[decodeHtml(key)] = decodeHtml(String(val));
                      });
                      return { ...vp, combination: normCombination };
                    });
                  }
                }

                normalizedProduct.attributes = attrData;
                normalizedProduct.technicalSpecs = {
                  dimensions: attrData?.technicalSpecs?.dimensions || normalizedProduct.technicalSpecs?.dimensions || "",
                  weight: attrData?.technicalSpecs?.weight || normalizedProduct.technicalSpecs?.weight || "",
                  material: attrData?.technicalSpecs?.material || normalizedProduct.technicalSpecs?.material || "",
                  other: attrData?.technicalSpecs?.other || normalizedProduct.technicalSpecs?.other || "",
                };
              } catch (e) {
                console.error("Error parsing/normalizing product attributes in admin:", e);
              }
            }

            // Extract single category name string from categories array relation
            if (typeof normalizedProduct.category === "string" && normalizedProduct.category !== "") {
              // Already set as a string by the api
            } else if (normalizedProduct.categories && normalizedProduct.categories.length > 0) {
              normalizedProduct.category = normalizedProduct.categories[0].name || "";
            } else {
              normalizedProduct.category = "";
            }

            // Normalize sensory fields for Admin Form hydration
            normalizedProduct.showInSensoryCompass = typeof normalizedProduct.showInSensoryCompass === "boolean"
              ? normalizedProduct.showInSensoryCompass
              : Boolean(normalizedProduct.show_in_sensory_compass);
            normalizedProduct.sensoryNoiseLevel = normalizedProduct.sensoryNoiseLevel || normalizedProduct.sensory_noise_level || "silent";
            normalizedProduct.sensorySize = normalizedProduct.sensorySize || normalizedProduct.sensory_size || "pocket";
            normalizedProduct.sensoryCategory = normalizedProduct.sensoryCategory || normalizedProduct.sensory_category || "manipuler";
            normalizedProduct.sensoryProfiles = Array.isArray(normalizedProduct.sensoryProfiles) && normalizedProduct.sensoryProfiles.length > 0
              ? normalizedProduct.sensoryProfiles
              : [];

            const productAttrs = normalizedProduct.attributes;
            const attrBadge = (productAttrs && typeof productAttrs === "object" && !Array.isArray(productAttrs) && typeof productAttrs.badge === "string")
              ? productAttrs.badge
              : "";
            normalizedProduct.badge = normalizedProduct.badge || attrBadge || "";
            const attrShowOnHome =
              productAttrs && typeof productAttrs === "object" && !Array.isArray(productAttrs)
                ? Boolean(productAttrs.showOnHome)
                : false;
            const attrHomeOrder =
              productAttrs && typeof productAttrs === "object" && !Array.isArray(productAttrs) && typeof productAttrs.homeOrder === "number"
                ? productAttrs.homeOrder
                : null;
            normalizedProduct.showOnHome = Boolean(normalizedProduct.showOnHome ?? attrShowOnHome);
            normalizedProduct.homeOrder =
              typeof normalizedProduct.homeOrder === "number" ? normalizedProduct.homeOrder : attrHomeOrder;

            // Hydrate product template (standard vs hero / grand format)
            const loadedTemplate = (productAttrs && typeof productAttrs === "object" && !Array.isArray(productAttrs) && (productAttrs as any).template) || (normalizedProduct as any).template;
            if (loadedTemplate === "hero" || loadedTemplate === "immersive" || loadedTemplate === "grand_format" || loadedTemplate === "grand-format") {
              setTemplate("hero");
            } else {
              setTemplate("standard");
            }

            // Hydrate variationsPack config
            const loadedVariationsPack =
              productAttrs && typeof productAttrs === "object" && !Array.isArray(productAttrs)
                ? (productAttrs as any).variationsPack
                : null;
            if (loadedVariationsPack && typeof loadedVariationsPack === "object") {
              setVariationsPack({
                enabled: Boolean(loadedVariationsPack.enabled),
                price: typeof loadedVariationsPack.price === "number" ? loadedVariationsPack.price : parseFloat(String(loadedVariationsPack.price || "0")) || 0,
                attributeName: typeof loadedVariationsPack.attributeName === "string" ? loadedVariationsPack.attributeName : "",
                label: typeof loadedVariationsPack.label === "string" ? loadedVariationsPack.label : "",
              });
            } else {
              setVariationsPack({ enabled: false, price: 0, attributeName: "", label: "" });
            }

            // Hydrate waterproofOption config (Option Vase Étanche)
            const loadedWaterproof =
              productAttrs && typeof productAttrs === "object" && !Array.isArray(productAttrs)
                ? (productAttrs as any).waterproofOption
                : null;
            if (loadedWaterproof && typeof loadedWaterproof === "object") {
              const parsedExtra =
                typeof loadedWaterproof.extraPrice === "number"
                  ? loadedWaterproof.extraPrice
                  : parseFloat(String(loadedWaterproof.extraPrice ?? DEFAULT_WATERPROOF_OPTION.extraPrice));
              setWaterproofOption({
                enabled: Boolean(loadedWaterproof.enabled),
                extraPrice: isNaN(parsedExtra) ? DEFAULT_WATERPROOF_OPTION.extraPrice : parsedExtra,
                standardDescription: typeof loadedWaterproof.standardDescription === "string" ? loadedWaterproof.standardDescription : "",
                waterproofDescription: typeof loadedWaterproof.waterproofDescription === "string" ? loadedWaterproof.waterproofDescription : "",
              });
            } else {
              setWaterproofOption({
                enabled: false,
                extraPrice: DEFAULT_WATERPROOF_OPTION.extraPrice,
                standardDescription: "",
                waterproofDescription: "",
              });
            }

            const modDate = normalizedProduct.lastModified || 
                            normalizedProduct.attributes?.lastModified || 
                            normalizedProduct.attributes?.updatedAt || 
                            normalizedProduct.dateCreated || 
                            normalizedProduct.date_created || 
                            null;
            if (modDate) {
              setLastModifiedDate(modDate);
            }

            setForm(normalizedProduct);
          }
        } else {
          alert("Erreur lors de la récupération des détails du produit.");
        }
      } catch (e) {
        console.error("Failed to load product details:", e);
      } finally {
        setLoadingProduct(false);
      }
    };

    const fetchTaxonomies = async () => {
      try {
        const res = await fetch("/api/admin/taxonomy");
        if (res.ok) {
          const data = await res.json();
          setV2Taxonomies(data.items || []);
        }
      } catch (e) {
        console.error("Failed to load V2 taxonomies:", e);
      }
    };

    fetchPredefined();
    fetchCategories();
    fetchTaxonomies();
    fetchProductDetails();

    // Charger le mapping de taxonomie existant si produit existant
    if (!isNew && productId && productId !== "new") {
      const numId = typeof productId === "string" ? parseInt(productId, 10) : productId;
      if (!isNaN(numId)) {
        fetch(`/api/admin/taxonomy/product/${numId}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((mapData) => {
            if (mapData?.mapping) {
              if (mapData.mapping.universeId) setSelectedUniverseId(mapData.mapping.universeId);
              if (mapData.mapping.categoryId) setSelectedCategoryId(mapData.mapping.categoryId);
              if (Array.isArray(mapData.mapping.collectionIds)) {
                setSelectedCollectionIds(mapData.mapping.collectionIds);
              }
            }
          })
          .catch((err) => console.warn("Could not load taxonomy mapping:", err));
      }
    }
  }, [productId, isNew]);

  // Dérivation des listes V2.1
  const v2Universes = useMemo(
    () => v2Taxonomies.filter((t) => t.type === "universe" && t.is_active),
    [v2Taxonomies]
  );

  const v2CategoriesForUniverse = useMemo(() => {
    if (!selectedUniverseId) return [];
    return v2Taxonomies.filter(
      (t) => t.type === "category" && t.parent_id === selectedUniverseId && t.is_active
    );
  }, [v2Taxonomies, selectedUniverseId]);

  const v2Collections = useMemo(
    () => v2Taxonomies.filter((t) => t.type === "collection" && t.is_active),
    [v2Taxonomies]
  );

  // Synchronise le payload V2 pour la sauvegarde automatique
  useEffect(() => {
    setTaxonomyV2Payload({
      universeId: selectedUniverseId,
      categoryId: selectedCategoryId,
      collectionIds: selectedCollectionIds,
      tagIds: [],
    });
  }, [selectedUniverseId, selectedCategoryId, selectedCollectionIds]);

  // Auto-inférence de l'univers et catégorie si non encore mappé dans la V2
  useEffect(() => {
    if (v2Taxonomies.length === 0 || selectedCategoryId || !form.category) return;
    const catNameLower = form.category.toLowerCase().trim();
    const match = v2Taxonomies.find(
      (t) =>
        t.type === "category" &&
        (t.name.toLowerCase() === catNameLower ||
          catNameLower.includes(t.name.toLowerCase()) ||
          t.name.toLowerCase().includes(catNameLower))
    );
    if (match) {
      setSelectedCategoryId(match.id);
      if (match.parent_id) setSelectedUniverseId(match.parent_id);
    } else {
      if (catNameLower.includes("fidget") || catNameLower.includes("clicker")) {
        const tactileUniv = v2Taxonomies.find((t) => t.type === "universe" && t.slug === "tactile");
        if (tactileUniv) setSelectedUniverseId(tactileUniv.id);
      } else if (catNameLower.includes("animal") || catNameLower.includes("figurine")) {
        const artToysUniv = v2Taxonomies.find((t) => t.type === "universe" && t.slug === "art-toys");
        if (artToysUniv) setSelectedUniverseId(artToysUniv.id);
      }
    }
  }, [v2Taxonomies, form.category, selectedCategoryId]);

  const handleUniverseSelect = (univId: number | null) => {
    setSelectedUniverseId(univId);
    if (selectedCategoryId) {
      const cur = v2Taxonomies.find((t) => t.id === selectedCategoryId);
      if (cur && cur.parent_id !== univId) {
        setSelectedCategoryId(null);
        set("category")("");
      }
    }
  };

  const handleCategorySelect = (catId: number | null) => {
    setSelectedCategoryId(catId);
    const found = v2Taxonomies.find((t) => t.id === catId);
    if (found) {
      set("category")(found.name);
    } else {
      set("category")("");
    }
  };

  const toggleCollection = (colId: number) => {
    setSelectedCollectionIds((prev) =>
      prev.includes(colId) ? prev.filter((id) => id !== colId) : [...prev, colId]
    );
  };

  useEffect(() => {
    if (isNew) {
      document.title = form.name.trim() ? `ADMIN | Produit - ${form.name.trim()}` : "ADMIN | Produit - Nouveau";
    } else {
      document.title = form.name.trim() ? `ADMIN | Produit - ${form.name.trim()}` : "ADMIN | Produit";
    }
  }, [form.name, isNew]);

  // Image upload states & ref
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const convertToWebP = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = document.createElement("img");
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Failed to get canvas context"));
            return;
          }

          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width = Math.round((width * MAX_HEIGHT) / height);
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error("Canvas toBlob returned null"));
              }
            },
            "image/webp",
            0.82
          );
        };
        img.onerror = () => reject(new Error("Failed to load image element"));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
  };

  const uploadImage = async (file: File) => {
    // Maximum direct upload size limit for serverless HTTP POST requests (4.5MB)
    const MAX_FILE_SIZE_MB = 4.5;
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);
      alert(
        `⚠️ Fichier trop volumineux (${fileSizeMB} Mo)\n\n` +
        `Pour des raisons de limites serveur (Vercel / Next.js), le téléversement direct est limité à ${MAX_FILE_SIZE_MB} Mo par fichier.\n\n` +
        `Solutions pour votre vidéo :\n` +
        `1. Compressez la vidéo sous ${MAX_FILE_SIZE_MB} Mo (ex: avec Handbrake, CapCut ou Clideo — une vidéo web courte 720p pèse généralement 2-3 Mo).\n` +
        `2. Ou hébergez la vidéo sur YouTube, Cloudinary, Vercel Blob ou un Drive, puis utilisez l'option "+ Ajouter par URL".`
      );
      return;
    }

    setIsUploadingImage(true);
    try {
      let fileToUpload = file;
      if (file.type.startsWith("image/")) {
        const webpBlob = await convertToWebP(file);
        fileToUpload = new File([webpBlob], `${file.name.split(".")[0] || "image"}_optimized.webp`, {
          type: "image/webp"
        });
      }

      const formData = new FormData();
      formData.append("file", fileToUpload);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData
      });

      const responseText = await res.text();
      let data: any = null;
      try {
        data = JSON.parse(responseText);
      } catch {
        // Response wasn't valid JSON (e.g. plain text or HTML error from server proxy)
      }

      const uploadedUrl = data?.imageUrl || data?.url || data?.src;

      if (res.ok && uploadedUrl) {
        const newImage = {
          id: Date.now() + Math.floor(Math.random() * 1000),
          src: uploadedUrl,
          alt: form.name || "Média produit"
        };
        setForm(prev => ({ ...prev, images: [...prev.images, newImage] }));
      } else {
        let errorMsg = data?.error;
        if (!errorMsg) {
          if (res.status === 413 || responseText.includes("Request Entity Too Large")) {
            errorMsg = "Le fichier dépasse la limite serveur de 4,5 Mo pour l'import direct. Veuillez la compresser sous 4 Mo ou utiliser l'option '+ Ajouter par URL'.";
          } else {
            errorMsg = `Erreur serveur (${res.status}) : ${responseText.slice(0, 150) || 'Erreur inconnue'}`;
          }
        }
        alert(`Erreur d'upload : ${errorMsg}`);
      }
    } catch (err: any) {
      console.error("Upload media error:", err);
      alert(`Erreur lors du traitement du média : ${err.message}`);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const removeImage = (id: number) => {
    setForm(prev => ({ ...prev, images: prev.images.filter(img => img.id !== id) }));
  };

  const seoScore = computeSeoScore(form);
  const seoColor = seoScore >= 75 ? "#059669" : seoScore >= 50 ? "#f59e0b" : "#dc2626";

  const set = <K extends keyof ProductData>(key: K) => (value: ProductData[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const addTag = (rawInput?: string) => {
    const textToProcess = rawInput !== undefined ? rawInput : newTag;
    if (!textToProcess || !textToProcess.trim()) return;

    // Split by commas, semicolons, pipes, or newlines
    const candidateTags = textToProcess
      .split(/[,;\n|]+/)
      .map(t => t.trim().replace(/^["']|["']$/g, ""))
      .filter(t => t.length > 0);

    if (candidateTags.length === 0) return;

    const updatedTags = [...form.tags];
    let addedCount = 0;

    for (const tag of candidateTags) {
      if (!updatedTags.some(t => t.toLowerCase() === tag.toLowerCase())) {
        updatedTags.push(tag);
        addedCount++;
      }
    }

    if (addedCount > 0) {
      set("tags")(updatedTags);
    }
    setNewTag("");
  };

  const removeTag = (tag: string) => set("tags")(form.tags.filter((t) => t !== tag));

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isGeneratingSeo, setIsGeneratingSeo] = useState<boolean>(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [showTranslationEn, setShowTranslationEn] = useState<boolean>(false);
  const [aiSeoAdvice, setAiSeoAdvice] = useState<string[]>([]);
  const [isAiModalOpen, setIsAiModalOpen] = useState<boolean>(false);
  const [aiUse, setAiUse] = useState<string>("");
  const [aiTarget, setAiTarget] = useState<string>("");
  const [aiFeatures, setAiFeatures] = useState<string>("");
  const [aiDetails, setAiDetails] = useState<string>("");

  const handleTranslateProduct = async () => {
    if (!form.name.trim()) {
      alert("Veuillez saisir au moins le nom du produit avant de lancer la traduction.");
      return;
    }
    setIsTranslating(true);
    try {
      const res = await fetch("/api/admin/translate-product", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: form.name,
          shortDescription: form.shortDescription,
          description: form.description,
          metaTitle: form.metaTitle,
          metaDescription: form.metaDescription
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setForm(prev => ({
          ...prev,
          nameEn: data.nameEn || prev.nameEn,
          shortDescriptionEn: data.shortDescriptionEn || prev.shortDescriptionEn,
          descriptionEn: data.descriptionEn || prev.descriptionEn,
          metaTitleEn: data.metaTitleEn || prev.metaTitleEn,
          metaDescriptionEn: data.metaDescriptionEn || prev.metaDescriptionEn
        }));
        alert("✨ Traduction anglaise générée avec succès par l'IA !");
      } else {
        alert(data.error || "Erreur lors de la traduction.");
      }
    } catch (e) {
      alert("Erreur réseau lors de la communication avec l'API de traduction.");
    } finally {
      setIsTranslating(false);
    }
  };

  const handleGenerateDescription = async () => {
    if (!form.name.trim()) {
      alert("Veuillez saisir le nom du produit avant de lancer la génération.");
      return;
    }
    setIsGenerating(true);
    setIsAiModalOpen(false); // Close the modal upon starting generation
    try {
      const res = await fetch("/api/admin/generate-description", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: form.name,
          shortDescription: form.shortDescription,
          category: form.category,
          aiUse,
          aiTarget,
          aiFeatures,
          aiDetails
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setForm(prev => ({
          ...prev,
          description: data.description || prev.description,
          metaTitle: data.seoTitle || prev.metaTitle,
          metaDescription: data.seoMetaDesc || prev.metaDescription
        }));
        if (data.seoAdvice) {
          setAiSeoAdvice(data.seoAdvice);
        }
      } else {
        alert(data.error || "Erreur de génération.");
      }
    } catch (e) {
      alert("Erreur réseau lors de la communication avec l'API.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateSeoOnly = async () => {
    if (!form.name.trim()) {
      alert("Veuillez saisir au moins le nom du produit avant de lancer la génération SEO.");
      return;
    }
    setIsGeneratingSeo(true);
    try {
      const res = await fetch("/api/admin/generate-description", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: form.name,
          shortDescription: form.shortDescription,
          category: form.category,
          aiUse,
          aiTarget,
          aiFeatures,
          aiDetails
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setForm(prev => ({
          ...prev,
          metaTitle: data.seoTitle || prev.metaTitle,
          metaDescription: data.seoMetaDesc || prev.metaDescription
        }));
        if (data.seoAdvice) {
          setAiSeoAdvice(data.seoAdvice);
        }
        alert("✨ Contenu SEO (Meta Title & Meta Description) généré avec succès par l'IA !");
      } else {
        alert(data.error || "Erreur lors de la génération SEO.");
      }
    } catch (e) {
      alert("Erreur réseau lors de la communication avec l'API.");
    } finally {
      setIsGeneratingSeo(false);
    }
  };

  const addVariation = () =>
    set("variations")([...form.variations, { attribute: "", values: "", price: "" }]);

  const updateVariation = (idx: number, field: keyof typeof form.variations[0], value: string) => {
    const updated = form.variations.map((v, i) => (i === idx ? { ...v, [field]: value } : v));
    set("variations")(updated);
  };

  const handleSave = async () => {
    const targetId = isNew ? "new" : (form.id || productId);
    if (!targetId) {
      alert("Impossible de sauvegarder un nouveau produit pour l'instant (ID manquant).");
      return;
    }

    setIsSaving(true);
    try {
      const payloadToSave = {
        ...form,
        showOnHome: Boolean(form.showOnHome),
        homeOrder: form.homeOrder !== undefined && form.homeOrder !== null && String(form.homeOrder) !== "" ? Number(form.homeOrder) : null,
        template,
        attributes: {
          ...(form.attributes || { attributes: [], variationPrices: [] }),
          showOnHome: Boolean(form.showOnHome),
          homeOrder: form.homeOrder !== undefined && form.homeOrder !== null && String(form.homeOrder) !== "" ? Number(form.homeOrder) : null,
          template,
          technicalSpecs: form.technicalSpecs,
          variationsPack: variationsPack.enabled
            ? {
                enabled: true,
                price: Number(variationsPack.price) || 0,
                attributeName: variationsPack.attributeName || undefined,
                label: variationsPack.label?.trim() || undefined,
              }
            : { enabled: false, price: Number(variationsPack.price) || 0 },
          waterproofOption: waterproofOption.enabled
            ? {
                enabled: true,
                extraPrice: Number(waterproofOption.extraPrice) || 0,
                standardDescription: waterproofOption.standardDescription?.trim() || undefined,
                waterproofDescription: waterproofOption.waterproofDescription?.trim() || undefined,
              }
            : { enabled: false, extraPrice: Number(waterproofOption.extraPrice) || DEFAULT_WATERPROOF_OPTION.extraPrice },
        }
      };
      const res = await fetch(`/api/products/${targetId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payloadToSave),
      });

      if (res.ok) {
        const data = await res.json();
        const savedId = (data.product && (data.product.id || data.product.slug)) || targetId;

        // Sauvegarde coordonnée de la taxonomie V2.1
        if (taxonomyV2Payload && savedId && savedId !== "new") {
          try {
            await fetch(`/api/admin/taxonomy/product/${savedId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(taxonomyV2Payload),
            });
          } catch (tErr) {
            console.warn("Taxonomy V2.1 sync notice:", tErr);
          }
        }

        setSaved(true);
        setLastModifiedDate(new Date().toISOString());
        if (isNew && data.product) {
          router.push(`/admin/products/${data.product.id || data.product.slug}`);
        } else {
          router.refresh();
        }
        setTimeout(() => setSaved(false), 2500);
      } else {
        const errorData = await res.json();
        alert(`Erreur lors de la sauvegarde : ${errorData.error || 'Erreur'}${errorData.details ? ` (${errorData.details})` : ''}`);
      }
    } catch (err: any) {
      console.error("Save error:", err);
      alert(`Erreur réseau lors de la sauvegarde : ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (loadingProduct) {
    return (
      <div className="min-h-[400px] flex items-center justify-center font-sans">
        <div className={`text-xs ${cls.textMuted} uppercase tracking-widest font-black animate-pulse`}>
          Chargement du produit... 📦
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Link href="/admin/products" className="text-gray-500 hover:text-white transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <h1 className={`text-3xl font-black font-antonio uppercase tracking-tight ${cls.textMain}`}>
              {isNew ? "Nouveau produit" : form.name || "Modifier le produit"}
            </h1>
            {!isNew && (
              <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                form.status === "publish"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : "bg-gray-500/10 text-gray-400 border-gray-500/20"
              }`}>
                {form.status === "publish" ? "Publié" : "Brouillon"}
              </span>
            )}
          </div>
          <p className={`text-sm ${cls.textMuted}`}>
            {isNew ? "Renseignez les informations du nouveau produit." : `ID #${form.id} · /${form.slug}`}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <div className="flex items-center gap-3">
            <select
              value={form.status}
              onChange={(e) => set("status")(e.target.value)}
              className={`${cls.cardBg} border ${cls.border} text-sm ${cls.textMuted} rounded-xl px-3 py-2 focus:outline-none cursor-pointer`}
            >
              <option value="draft">Brouillon</option>
              <option value="publish">Publier</option>
            </select>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all cursor-pointer ${
                isSaving
                  ? "bg-[#2F3CD9] text-white opacity-90 cursor-wait shadow-md"
                  : saved
                  ? "bg-emerald-500 text-white"
                  : "bg-white text-black hover:bg-white/90 shadow-lg shadow-white/5"
              }`}
            >
              {isSaving ? (
                <>
                  <svg className="w-4 h-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Sauvegarde en cours...</span>
                </>
              ) : saved ? (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Sauvegardé</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                  </svg>
                  <span>Sauvegarder</span>
                </>
              )}
            </button>
          </div>

          {/* Info dernière modif sous le bouton sauvegarder */}
          <div className={`text-[11px] ${cls.textMuted} flex items-center gap-1.5 font-medium`}>
            <svg className="w-3.5 h-3.5 opacity-60 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>
              {lastModifiedDate
                ? `Dernière modif : ${formatLastModified(lastModifiedDate)}`
                : isNew
                ? "Nouveau produit (non enregistré)"
                : "Dernière modif : —"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column - main form */}
          <div className="lg:col-span-2 space-y-6">

            {/* SÉLECTEUR DE GABARIT / TEMPLATE */}
            <div className={`${cls.cardBg} border ${cls.border} rounded-3xl p-6 flex flex-col gap-5 shadow-xs transition-colors`}>
              <div className="flex items-center justify-between pb-3.5 border-b border-zinc-200/80">
                <div className="flex items-center gap-2.5">
                  <span className="text-[#ff4f00]">
                    <Sparkles className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className={`text-sm font-bold ${cls.textMain} uppercase tracking-widest font-antonio`}>
                      Modèle de fiche produit
                    </h2>
                    <p className={`text-xs ${cls.textMuted} mt-0.5`}>
                      Choisissez la mise en page publique pour ce produit sur le site.
                    </p>
                  </div>
                </div>
                <span className={`text-[11px] font-mono font-bold px-3 py-1 rounded-full border ${
                  template === "hero"
                    ? "bg-[#ff4f00]/10 text-[#ff4f00] border-[#ff4f00]/30"
                    : "bg-zinc-100 text-zinc-700 border-zinc-200"
                }`}>
                  {template === "hero" ? "🖼️ Grand Format (Hero XXL)" : "📦 Standard (2 colonnes)"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Standard */}
                <button
                  type="button"
                  onClick={() => setTemplate("standard")}
                  className={`p-4.5 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col gap-2.5 ${
                    template === "standard"
                      ? "border-[#ff4f00] bg-[#ff4f00]/5 ring-2 ring-[#ff4f00]/25 shadow-xs"
                      : `${cls.cardBg} ${cls.border} hover:border-zinc-400/80 hover:bg-zinc-50/50`
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">📦</span>
                    {template === "standard" ? (
                      <span className="w-5 h-5 rounded-full bg-[#ff4f00] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-zinc-300" />
                    )}
                  </div>
                  <div>
                    <div className={`text-sm font-bold ${cls.textMain} flex items-center gap-2`}>
                      <span>Fiche Standard</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-200/60 text-zinc-700">2 colonnes</span>
                    </div>
                    <p className={`text-xs ${cls.textMuted} mt-1 leading-relaxed`}>
                      Disposition classique : photo carrée à gauche, options, boussole sensorielle et bouton d&apos;achat à droite.
                    </p>
                  </div>
                </button>

                {/* 2. Grand Format / Hero XXL */}
                <button
                  type="button"
                  onClick={() => setTemplate("hero")}
                  className={`p-4.5 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col gap-2.5 ${
                    template === "hero"
                      ? "border-[#ff4f00] bg-[#ff4f00]/5 ring-2 ring-[#ff4f00]/25 shadow-xs"
                      : `${cls.cardBg} ${cls.border} hover:border-zinc-400/80 hover:bg-zinc-50/50`
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">🖼️</span>
                    {template === "hero" ? (
                      <span className="w-5 h-5 rounded-full bg-[#ff4f00] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-zinc-300" />
                    )}
                  </div>
                  <div>
                    <div className={`text-sm font-bold ${cls.textMain} flex items-center gap-2`}>
                      <span>Fiche Grand Format</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#ff4f00]/15 text-[#ff4f00] font-semibold">Hero XXL</span>
                    </div>
                    <p className={`text-xs ${cls.textMuted} mt-1 leading-relaxed`}>
                      Photo immersive en très grand en haut sous le menu, avec toutes les propriétés, options et descriptions standard en-dessous.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* 1. Informations de base */}
            <SectionCard
              title="Informations de base"
              icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
              cardBg={cls.cardBg} border={cls.border} textMain={cls.textMain}
            >
              <InputField
                label="Nom du produit"
                value={form.name}
                onChange={(v) => {
                  set("name")(v);
                  set("slug")(slugify(v));
                }}
                placeholder="Ex: Fidget Iris Mécanique"
                inputBg={cls.inputBg} border={cls.border} textMain={cls.textMain} textMuted={cls.textMuted}
              />
              <div className="flex flex-col gap-1.5">
                <label className={`text-xs font-semibold ${cls.textMuted} uppercase tracking-wider`}>Slug (URL)</label>
                <div className={`flex items-center gap-2 ${cls.inputBg} border ${cls.border} rounded-xl px-4 py-2.5`}>
                  <span className={`text-xs ${cls.textFaint}`}>spoolio.fr/product/</span>
                  <input
                    value={form.slug}
                    onChange={(e) => set("slug")(e.target.value)}
                    className={`flex-1 bg-transparent text-sm ${cls.textMain} focus:outline-none`}
                    placeholder="badge-nfc-goofy"
                  />
                </div>
              </div>
              {/* ========================================================= */}
              {/* CLASSIFICATION & TAXONOMIE V2.1                           */}
              {/* ========================================================= */}
              <div className="flex flex-col gap-4 p-4.5 rounded-2xl bg-zinc-50/70 border border-zinc-200/90 shadow-2xs">
                <div className="flex items-center justify-between pb-2.5 border-b border-zinc-200/70">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#ff4f00]" />
                    <span className={`text-xs font-bold ${cls.textMain} uppercase tracking-wider font-antonio`}>
                      Classification V2.1 • Boutique Spoolio
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-[#ff4f00] bg-[#ff4f00]/10 px-2.5 py-0.5 rounded-full border border-[#ff4f00]/25">
                    Univers &gt; Catégorie
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* 1. UNIVERS */}
                  <div className="flex flex-col gap-1.5">
                    <label className={`text-[11px] font-semibold ${cls.textMuted} uppercase tracking-wider flex items-center gap-1.5`}>
                      <FolderTree className="w-3.5 h-3.5 text-[#ff4f00]" />
                      <span>1. Univers Spoolio</span>
                      <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={selectedUniverseId || ""}
                      onChange={(e) => handleUniverseSelect(e.target.value ? Number(e.target.value) : null)}
                      className={`${cls.inputBg} border ${cls.border} rounded-xl px-3.5 py-2.5 text-sm font-medium ${cls.textMain} focus:outline-none focus:border-[#ff4f00] cursor-pointer`}
                    >
                      <option value="">— Choisir un Univers —</option>
                      {v2Universes.map((u) => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                    <p className={`text-[11px] ${cls.textMuted}`}>
                      Définit le rayon principal (Art Toys, Tactile, Objets &amp; Déco, Tabletop).
                    </p>
                  </div>

                  {/* 2. CATÉGORIE DÉCOULANTE */}
                  <div className="flex flex-col gap-1.5">
                    <label className={`text-[11px] font-semibold ${cls.textMuted} uppercase tracking-wider flex items-center gap-1.5`}>
                      <Layers className="w-3.5 h-3.5 text-[#ff4f00]" />
                      <span>2. Catégorie de l&apos;Univers</span>
                      <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={selectedCategoryId || ""}
                      disabled={!selectedUniverseId}
                      onChange={(e) => handleCategorySelect(e.target.value ? Number(e.target.value) : null)}
                      className={`${cls.inputBg} border ${cls.border} rounded-xl px-3.5 py-2.5 text-sm font-medium ${cls.textMain} focus:outline-none focus:border-[#ff4f00] cursor-pointer disabled:opacity-50`}
                    >
                      <option value="">
                        {selectedUniverseId ? "— Choisir la catégorie —" : "— Sélectionnez d'abord un Univers —"}
                      </option>
                      {v2CategoriesForUniverse.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <p className={`text-[11px] ${cls.textMuted}`}>
                      Rattachement direct dans le menu et le fil d&apos;Ariane.
                    </p>
                  </div>
                </div>

                {/* 3. SÉRIES & COLLECTIONS THÉMATIQUES */}
                <div className="flex flex-col gap-2 pt-2.5 border-t border-zinc-200/60">
                  <div className="flex items-center justify-between">
                    <label className={`text-[11px] font-semibold ${cls.textMuted} uppercase tracking-wider flex items-center gap-1.5`}>
                      <Tag className="w-3.5 h-3.5 text-[#ff4f00]" />
                      <span>3. Séries &amp; Collections Thématiques</span>
                    </label>
                    <span className="text-[10px] text-zinc-400 font-mono">Optionnel • Choix multiples</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {v2Collections.map((col) => {
                      const isSelected = selectedCollectionIds.includes(col.id);
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => toggleCollection(col.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border ${
                            isSelected
                              ? "bg-zinc-950 text-white border-zinc-950 shadow-xs"
                              : "bg-white text-zinc-700 hover:text-zinc-950 border-zinc-200 hover:border-zinc-300"
                          }`}
                        >
                          <span>{col.name}</span>
                          {isSelected && <Check className="w-3 h-3 text-[#ff4f00]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {(() => {
                const isSensory =
                  selectedUniverseId === 2 ||
                  (form.category || "").toLowerCase().includes("fidget") ||
                  (form.category || "").toLowerCase().includes("clicker") ||
                  (form.category || "").toLowerCase().includes("mecanisme") ||
                  (form.category || "").toLowerCase().includes("tactile");
                if (!isSensory) return null;

              return (
                <SectionCard
                  title="Boussole Sensorielle & Critères Fidgets"
                  icon={<span className="text-lg">🧭</span>}
                  cardBg={cls.cardBg} border={cls.border} textMain={cls.textMain}
                >
                  {/* Checkbox Visibilité */}
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/5 border border-white/10">
                    <input
                      type="checkbox"
                      id="showInSensoryCompass"
                      checked={!!form.showInSensoryCompass}
                      onChange={(e) => setForm(prev => ({ ...prev, showInSensoryCompass: e.target.checked }))}
                      className="w-5 h-5 accent-[#ff4f00] rounded cursor-pointer"
                    />
                    <label htmlFor="showInSensoryCompass" className="flex flex-col cursor-pointer">
                      <span className={`text-sm font-bold ${cls.textMain}`}>Afficher ce produit dans la Boussole Sensorielle 🧭</span>
                      <span className={`text-xs ${cls.textMuted}`}>Active la recommandation interactive pour les visiteurs cherchant des fidgets</span>
                    </label>
                  </div>

                  {/* Critères Sensoriels */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-2">

                    {/* Niveau de Bruit (Barre de Slide) */}
                    <div className="flex flex-col gap-2.5 sm:col-span-2 bg-white/5 border border-white/10 p-4 rounded-2xl">
                      <div className="flex items-center justify-between">
                        <label className={`text-xs font-semibold ${cls.textMuted} uppercase tracking-wider flex items-center gap-2`}>
                          <span>🔊 Niveau de Bruit (Crans de 1 à 10) :</span>
                        </label>
                        <span className="font-extrabold text-sm text-[#ff4f00]">
                          {formatNoiseLevelText(parseNoiseLevel(form.sensoryNoiseLevel))}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        step="1"
                        value={parseNoiseLevel(form.sensoryNoiseLevel)}
                        onChange={(e) => {
                          const val = e.target.value;
                          setForm(prev => ({ ...prev, sensoryNoiseLevel: val }));
                        }}
                        className="w-full h-2.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#ff4f00]"
                      />
                      <div className="flex justify-between text-[10px] font-bold text-neutral-400 px-1 pt-1 select-none">
                        <span className="cursor-pointer hover:text-white" onClick={() => setForm(prev => ({ ...prev, sensoryNoiseLevel: "1" }))}>1 (Silencieux)</span>
                        <span className="cursor-pointer hover:text-white" onClick={() => setForm(prev => ({ ...prev, sensoryNoiseLevel: "5" }))}>5 (Clic doux)</span>
                        <span className="cursor-pointer hover:text-white" onClick={() => setForm(prev => ({ ...prev, sensoryNoiseLevel: "10" }))}>10 (Ultra sonore)</span>
                      </div>
                    </div>

                    {/* Compacité / Format (Segmented Control) */}
                    <div className="flex flex-col gap-2 sm:col-span-2">
                      <label className={`text-xs font-semibold ${cls.textMuted} uppercase tracking-wider`}>Compacité / Format 📏</label>
                      <div className="grid grid-cols-3 gap-2 p-1.5 bg-white/5 border border-white/10 rounded-2xl">
                        {[
                          { id: "pocket", icon: "📏", label: "Poche / Porte-clé", sub: "1 main discret" },
                          { id: "medium", icon: "🖥️", label: "Moyen / Bureau", sub: "Main complète" },
                          { id: "large", icon: "🤲", label: "Grand Format", sub: "Deux mains" },
                        ].map((item) => {
                          const isSelected = (form.sensorySize || "pocket") === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setForm(prev => ({ ...prev, sensorySize: item.id }))}
                              className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-xl transition-all cursor-pointer text-center select-none ${
                                isSelected
                                  ? "bg-[#ff4f00] text-white font-extrabold shadow-md shadow-[#ff4f00]/30"
                                  : "text-neutral-400 hover:text-white hover:bg-white/5 font-medium"
                              }`}
                            >
                              <span className="text-xs sm:text-sm font-bold">{item.icon} {item.label}</span>
                              <span className="text-[10px] opacity-80 mt-0.5">{item.sub}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Type de manipulation (Segmented Control) */}
                    <div className="flex flex-col gap-2 sm:col-span-2">
                      <label className={`text-xs font-semibold ${cls.textMuted} uppercase tracking-wider`}>Type de manipulation sensorielle 🤲</label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-1.5 bg-white/5 border border-white/10 rounded-2xl">
                        {[
                          { id: "cliquer", icon: "🎯", label: "Cliquer" },
                          { id: "manipuler", icon: "🌀", label: "Manipuler" },
                          { id: "resoudre", icon: "🧩", label: "Résoudre" },
                          { id: "tourner", icon: "🔄", label: "Tourner / Spinner" },
                          { id: "presser", icon: "🧽", label: "Presser / Antistress" },
                          { id: "toucher", icon: "✨", label: "Toucher / Texture" },
                        ].map((item) => {
                          const isSelected = (form.sensoryCategory || "cliquer") === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setForm(prev => ({ ...prev, sensoryCategory: item.id }))}
                              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl transition-all cursor-pointer text-xs font-bold select-none ${
                                isSelected
                                  ? "bg-[#2F3CD9] text-white font-extrabold shadow-md shadow-[#2F3CD9]/30"
                                  : "text-neutral-400 hover:text-white hover:bg-white/5"
                              }`}
                            >
                              <span>{item.icon}</span>
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Profils & Besoins */}
                    <div className="flex flex-col gap-2 sm:col-span-2">
                      <label className={`text-xs font-semibold ${cls.textMuted} uppercase tracking-wider`}>Besoins & Profils ciblés 🧠</label>
                      <div className="flex flex-wrap gap-3">
                        {[
                          { id: "tdah", label: "TDAH (Hyperactivité & Besoins moteurs)" },
                          { id: "anxiety", label: "Anxiété & Anti-stress" },
                          { id: "focus", label: "Focus & Concentration intense" },
                          { id: "autism", label: "Autisme & Stimulation sensorielle (TSA)" },
                        ].map((profile) => {
                          const currentProfiles = Array.isArray(form.sensoryProfiles) ? form.sensoryProfiles : [];
                          const isChecked = currentProfiles.includes(profile.id);

                          return (
                            <label key={profile.id} className="flex items-center gap-2 text-xs cursor-pointer select-none bg-white/5 border border-white/10 px-3 py-2 rounded-xl hover:bg-white/10">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  const updated = e.target.checked
                                    ? [...currentProfiles, profile.id]
                                    : currentProfiles.filter((p: string) => p !== profile.id);
                                  setForm(prev => ({ ...prev, sensoryProfiles: updated }));
                                }}
                                className="w-4 h-4 accent-[#ff4f00] rounded"
                              />
                              <span className={cls.textMain}>{profile.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </SectionCard>
              );
            })()}
            </SectionCard>

            {/* 2. Descriptions */}
            <SectionCard
              title="Descriptions"
              icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" /></svg>}
              cardBg={cls.cardBg} border={cls.border} textMain={cls.textMain}
            >
              <div className="flex flex-col gap-1.5">
                <label className={`text-xs font-semibold ${cls.textMuted} uppercase tracking-wider`}>Description courte</label>
                <WysiwygEditor
                  value={form.shortDescription}
                  onChange={(v) => set("shortDescription")(v)}
                  placeholder="Une phrase accrocheuse de présentation du produit…"
                  theme={theme}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className={`text-xs font-semibold ${cls.textMuted} uppercase tracking-wider`}>Description longue</label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!form.name.trim()) {
                        alert("Veuillez saisir le nom du produit avant de lancer la génération.");
                        return;
                      }
                      setIsAiModalOpen(true);
                    }}
                    disabled={isGenerating}
                    className={`flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full transition-colors cursor-pointer disabled:opacity-50 border ${
                      theme === "dark"
                        ? "text-white bg-white/10 hover:bg-white/15 border-white/20"
                        : "text-blue-700 bg-blue-50 hover:bg-blue-100 border-blue-200"
                    }`}
                  >
                    <svg className={`w-3 h-3 ${isGenerating ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      {isGenerating ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      )}
                    </svg>
                    {isGenerating ? "Optimisation..." : "Optimiser avec l'IA (SEO)"}
                  </button>
                </div>
                <WysiwygEditor
                  value={form.description}
                  onChange={(v) => set("description")(v)}
                  placeholder="Description détaillée du produit, matériaux, usage, dimensions…"
                  theme={theme}
                />
                <p className={`text-[11px] ${cls.textFaint}`}>{form.description.replace(/<[^>]+>/g, "").length} caractères</p>
              </div>
            </SectionCard>

            {/* 2b. Traduction Anglaise (EN 🇬🇧) - Masqué par défaut */}
            <div className="flex justify-end -mt-2">
              <button
                type="button"
                onClick={() => setShowTranslationEn(!showTranslationEn)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl border ${cls.border} ${cls.inputBg} ${cls.textMuted} hover:text-white transition-colors flex items-center gap-2 cursor-pointer shadow-sm`}
              >
                <span>🇬🇧</span>
                <span>{showTranslationEn ? "Masquer le bloc Traduction EN" : "Afficher le bloc Traduction EN (optionnel)"}</span>
                <span className="text-[10px] opacity-70">{showTranslationEn ? "▲" : "▼"}</span>
              </button>
            </div>

            {showTranslationEn && (
              <SectionCard
                title="Traduction Anglaise (EN 🇬🇧)"
                icon={<span className="text-base">🇬🇧</span>}
                cardBg={cls.cardBg} border={cls.border} textMain={cls.textMain}
              >
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">Version Anglaise pour l'International</span>
                    <span className={`text-[11px] ${cls.textFaint}`}>Renseignez les équivalents anglais ou laissez l'IA tout traduire en 1 clic.</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleTranslateProduct}
                    disabled={isTranslating}
                    className="flex items-center gap-1.5 text-xs font-black text-white bg-[#2F3CD9] hover:bg-[#2F3CD9]/80 px-4 py-2 rounded-xl transition-all cursor-pointer shadow-lg shadow-[#2F3CD9]/20 disabled:opacity-50"
                  >
                    <svg className={`w-3.5 h-3.5 ${isTranslating ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      {isTranslating ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      )}
                    </svg>
                    {isTranslating ? "Traduction en cours..." : "✨ Traduire en Anglais avec l'IA"}
                  </button>
                </div>

                <InputField
                  label="Nom du produit (EN)"
                  value={form.nameEn || ""}
                  onChange={(v) => set("nameEn")(v)}
                  placeholder="Ex: Mechanical Iris Fidget"
                  inputBg={cls.inputBg} border={cls.border} textMain={cls.textMain} textMuted={cls.textMuted}
                />

                <div className="flex flex-col gap-1.5">
                  <label className={`text-xs font-semibold ${cls.textMuted} uppercase tracking-wider`}>Description courte (EN)</label>
                  <WysiwygEditor
                    value={form.shortDescriptionEn || ""}
                    onChange={(v) => set("shortDescriptionEn")(v)}
                    placeholder="Catchy product short summary in English..."
                    theme={theme}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={`text-xs font-semibold ${cls.textMuted} uppercase tracking-wider`}>Description longue (EN)</label>
                  <WysiwygEditor
                    value={form.descriptionEn || ""}
                    onChange={(v) => set("descriptionEn")(v)}
                    placeholder="Detailed English product description, material info..."
                    theme={theme}
                  />
                </div>

                <InputField
                  label="SEO Meta Title (EN)"
                  value={form.metaTitleEn || ""}
                  onChange={(v) => set("metaTitleEn")(v)}
                  placeholder="English SEO Title"
                  inputBg={cls.inputBg} border={cls.border} textMain={cls.textMain} textMuted={cls.textMuted}
                />

                <TextareaField
                  label="SEO Meta Description (EN)"
                  value={form.metaDescriptionEn || ""}
                  onChange={(v) => set("metaDescriptionEn")(v)}
                  placeholder="English Google search result description..."
                  rows={2}
                  inputBg={cls.inputBg} border={cls.border} textMain={cls.textMain} textMuted={cls.textMuted}
                />
              </SectionCard>
            )}

            {/* 3. Photos & Vidéos */}
            <SectionCard
              title="Photos & Vidéos"
              icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>}
              cardBg={cls.cardBg} border={cls.border} textMain={cls.textMain}
            >
              {/* Hidden file input */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  files.forEach(uploadImage);
                }}
                multiple
                accept="image/*,video/*,.mp4,.webm,.mov"
                className="hidden"
              />

              {/* Media grid (Photos + Vidéos) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {form.images.map((img, idx) => {
                  const isVid = isVideoMedia(img.src);
                  const ytThumb = isYouTubeUrl(img.src) ? getYouTubeThumbnail(img.src) : null;
                  const isCover = idx === 0;

                  const setAsCover = (index: number) => {
                    if (index === 0) return;
                    setForm(prev => {
                      const newImages = [...prev.images];
                      const [selected] = newImages.splice(index, 1);
                      newImages.unshift(selected);
                      return { ...prev, images: newImages };
                    });
                  };

                  const moveMedia = (from: number, to: number) => {
                    if (to < 0 || to >= form.images.length) return;
                    setForm(prev => {
                      const newImages = [...prev.images];
                      const [moved] = newImages.splice(from, 1);
                      newImages.splice(to, 0, moved);
                      return { ...prev, images: newImages };
                    });
                  };

                  const assignedVariant = form.attributes?.imageVariants?.[img.src] || "";
                  const availableVariantOptions: { group: string; label: string; value: string }[] = [];
                  (form.attributes?.attributes || []).forEach((attr) => {
                    (attr.options || []).forEach((opt) => {
                      availableVariantOptions.push({
                        group: attr.name,
                        label: opt,
                        value: `${attr.name}: ${opt}`,
                      });
                    });
                  });

                  const updateImageVariant = (val: string) => {
                    setForm(prev => {
                      const prevAttrs = prev.attributes || { attributes: [], variationPrices: [], imageVariants: {} };
                      const nextMap = { ...(prevAttrs.imageVariants || {}) };
                      if (val && val.trim()) {
                        nextMap[img.src] = val.trim();
                      } else {
                        delete nextMap[img.src];
                      }
                      return {
                        ...prev,
                        attributes: {
                          ...prevAttrs,
                          imageVariants: nextMap,
                        },
                      };
                    });
                  };

                  return (
                    <div
                      key={img.id ? `img-${img.id}-${idx}` : `img-${idx}`}
                      className="flex flex-col gap-1.5"
                    >
                      <div
                        className={`relative aspect-square rounded-xl overflow-hidden ${cls.inputBg} border transition-all group ${
                          isCover ? "border-[#ff4f00] ring-2 ring-[#ff4f00]/30 shadow-md" : cls.border
                        }`}
                      >
                        {/* Cover Badge */}
                        {isCover && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 text-[9px] font-extrabold bg-[#ff4f00] text-white rounded-full shadow-lg z-20 uppercase tracking-widest flex items-center gap-1 no-invert">
                            ⭐ Couverture
                          </span>
                        )}

                        {/* Variant Badge */}
                        {assignedVariant && (
                          <span
                            className="absolute bottom-2 left-2 right-2 px-2 py-0.5 text-[9px] font-bold bg-zinc-950/85 backdrop-blur-xs text-white rounded-md shadow z-20 truncate text-center"
                            title={assignedVariant}
                          >
                            🏷️ {assignedVariant}
                          </span>
                        )}

                        {/* Thumbnail Content */}
                        {isVid ? (
                          <div className="w-full h-full relative flex items-center justify-center bg-black">
                            {ytThumb ? (
                              <Image src={ytThumb} alt={img.alt || "Vidéo YouTube"} fill unoptimized className="object-cover opacity-75" />
                            ) : (
                              <video src={img.src} muted className="object-cover w-full h-full opacity-60" />
                            )}
                            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                              <span className="text-xl">🎥</span>
                            </div>
                          </div>
                        ) : (
                          <Image src={img.src} alt={img.alt || "Média"} fill className="object-cover" />
                        )}

                        {/* Hover Action Overlay */}
                        <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-between p-2 z-10 select-none">
                          {/* Top bar overlay: Set Cover or Cover indicator */}
                          {!isCover ? (
                            <button
                              type="button"
                              onClick={() => setAsCover(idx)}
                              className="w-full py-1 text-[10px] font-bold bg-[#ff4f00] hover:bg-[#e04500] text-white rounded-lg transition-colors cursor-pointer shadow flex items-center justify-center gap-1"
                            >
                              <span>⭐ Image de couverture</span>
                            </button>
                          ) : (
                            <span className="text-[10px] font-black text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/30">
                              Image principale
                            </span>
                          )}

                          {/* Center overlay: Delete button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              removeImage(img.id);
                            }}
                            className="p-1.5 rounded-full bg-red-500/20 hover:bg-red-500/40 text-red-400 hover:text-red-300 transition-all cursor-pointer"
                            title="Supprimer ce média"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>

                          {/* Bottom bar overlay: Move Left / Move Right */}
                          <div className="flex items-center gap-1.5">
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => moveMedia(idx, idx - 1)}
                                className="px-2 py-0.5 text-[9px] font-bold bg-white/10 hover:bg-white/20 text-white rounded transition-colors cursor-pointer"
                                title="Déplacer vers la gauche"
                              >
                                ◀
                              </button>
                            )}
                            {idx < form.images.length - 1 && (
                              <button
                                type="button"
                                onClick={() => moveMedia(idx, idx + 1)}
                                className="px-2 py-0.5 text-[9px] font-bold bg-white/10 hover:bg-white/20 text-white rounded transition-colors cursor-pointer"
                                title="Déplacer vers la droite"
                              >
                                ▶
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Variant Identification Selector under each photo */}
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 px-0.5">
                          <span className="font-bold">Photo {idx + 1}</span>
                          {assignedVariant && (
                            <button
                              type="button"
                              onClick={() => updateImageVariant("")}
                              className="text-rose-500 hover:text-rose-700 font-bold cursor-pointer"
                              title="Retirer le variant"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                        {availableVariantOptions.length > 0 ? (
                          <select
                            value={
                              availableVariantOptions.some((o) => o.value === assignedVariant)
                                ? assignedVariant
                                : assignedVariant
                                ? "__custom__"
                                : ""
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === "__custom__") {
                                const custom = window.prompt("Nom du variant pour cette photo :", assignedVariant || "");
                                if (custom !== null) updateImageVariant(custom);
                              } else {
                                updateImageVariant(val);
                              }
                            }}
                            className={`w-full px-2 py-1 text-[11px] font-semibold rounded-lg border ${cls.inputBg} ${cls.border} focus:outline-none focus:border-[#ff4f00] truncate cursor-pointer`}
                          >
                            <option value="">— Variant (aucun) —</option>
                            {(form.attributes?.attributes || []).map((attr) => (
                              <optgroup key={attr.name} label={attr.name}>
                                {(attr.options || []).map((opt) => (
                                  <option key={`${attr.name}:${opt}`} value={`${attr.name}: ${opt}`}>
                                    {opt}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                            {assignedVariant &&
                              !availableVariantOptions.some((o) => o.value === assignedVariant) && (
                                <option value="__custom__">✏️ {assignedVariant}</option>
                              )}
                            <option value="__custom__">✏️ Autre / libellé libre...</option>
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={assignedVariant}
                            onChange={(e) => updateImageVariant(e.target.value)}
                            placeholder={`Variant photo ${idx + 1} (ex: Variant A)`}
                            className={`w-full px-2 py-1 text-[11px] rounded-lg border ${cls.inputBg} ${cls.border} focus:outline-none focus:border-[#ff4f00]`}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
                
                {/* Drag and Drop dropzone slot */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    const files = Array.from(e.dataTransfer.files);
                    files.forEach(uploadImage);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`aspect-square rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 transition-all duration-300 cursor-pointer select-none ${
                    isDragOver 
                      ? "border-[#2F3CD9] bg-[#2F3CD9]/5 text-[#2F3CD9] scale-98"
                      : `${theme === "dark" ? "border-[#2a2a35] hover:border-[#2F3CD9]/40" : "border-gray-300 hover:border-[#2F3CD9]/40"} ${cls.textFaint} hover:text-[#2F3CD9]`
                  }`}
                >
                  {isUploadingImage ? (
                    <div className="flex flex-col items-center gap-1.5 text-center">
                      <svg className="w-6 h-6 animate-spin text-[#2F3CD9]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span className="text-[10px] font-semibold text-[#2F3CD9]">Téléversement...</span>
                    </div>
                  ) : (
                    <>
                      <span className="text-xl">🎥 📸</span>
                      <span className="text-[10px] font-semibold text-center px-2">Photos &amp; Vidéos</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-white/5">
                <p className={`text-[11px] ${cls.textFaint} flex items-center gap-1.5`}>
                  <svg className="w-3.5 h-3.5 text-[#2F3CD9]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Accepte les fichiers images (PNG, JPG, WebP) et les vidéos (MP4, WebM, MOV).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const videoUrl = prompt("Saisissez l'URL de la vidéo (ex: https://.../demo.mp4 ou YouTube) :");
                    if (videoUrl && videoUrl.trim()) {
                      const newMedia = {
                        id: Date.now() + Math.floor(Math.random() * 1000),
                        src: videoUrl.trim(),
                        alt: form.name || "Vidéo démonstration"
                      };
                      setForm(prev => ({ ...prev, images: [...prev.images, newMedia] }));
                    }
                  }}
                  className="text-[11px] font-bold text-[#ff4f00] hover:underline cursor-pointer flex items-center gap-1"
                >
                  <span>+ Ajouter par URL (Vidéo / Image)</span>
                </button>
              </div>
            </SectionCard>

            {/* 4. Prix & Type */}
            <SectionCard
              title="Prix & Type de produit"
              icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>}
              cardBg={cls.cardBg} border={cls.border} textMain={cls.textMain}
            >
              {/* Toggle */}
              <div className={`flex ${cls.inputBg} border ${cls.border} rounded-xl p-1 w-fit`}>
                {[{ value: "simple", label: "Produit simple" }, { value: "variable", label: "Avec variations" }].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => set("productType")(opt.value)}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      form.productType === opt.value
                        ? "bg-[#2F3CD9] text-white"
                        : `${cls.textFaint} hover:${cls.textMuted}`
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {form.productType === "simple" && (
                <div className="grid grid-cols-2 gap-4">
                  <InputField label="Prix normal (€)" value={form.price} onChange={(v) => set("price")(v)} placeholder="12.00" type="number" inputBg={cls.inputBg} border={cls.border} textMain={cls.textMain} textMuted={cls.textMuted} />
                  <InputField label="Prix remisé (€)" value={form.salePrice} onChange={(v) => set("salePrice")(v)} placeholder="Laisser vide si pas de promo" type="number" inputBg={cls.inputBg} border={cls.border} textMain={cls.textMain} textMuted={cls.textMuted} />
                </div>
              )}

              {form.productType === "variable" && (
                <div className="flex flex-col gap-5">
                  {/* Section 1 : Attributs du produit */}
                  <div className={`flex flex-col gap-3 p-4 rounded-2xl ${cls.inputBg} border ${cls.border}`}>
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <h4 className={`text-xs font-bold ${cls.textMain} uppercase tracking-wider`}>Attributs Globaux (ex: Couleur A, Taille...)</h4>
                      
                      <div className="flex items-center gap-3">
                        {predefinedAttributes.length > 0 && (
                          <select
                            onChange={(e) => {
                              const val = e.target.value;
                              if (!val) return;
                              const attr = predefinedAttributes.find(a => a.id.toString() === val);
                              if (attr) {
                                const name = attr.name;
                                const options = attr.values.split(",").map(o => o.trim()).filter(Boolean);
                                const controlType = attr.controlType || "default";
                                const attrs = form.attributes?.attributes || [];
                                
                                if (attrs.some(a => a.name.toLowerCase() === name.toLowerCase())) {
                                  alert("Cet attribut est déjà présent sur le produit.");
                                  e.target.value = "";
                                  return;
                                }

                                set("attributes")({
                                  attributes: [...attrs, { name, options, controlType, defaultOption: options[0] || "" }],
                                  variationPrices: form.attributes?.variationPrices || []
                                });
                              }
                              e.target.value = "";
                            }}
                            className={`h-8 border rounded-lg px-2 text-[10px] outline-none ${cls.inputBg} ${cls.border} ${cls.textMain} focus:border-[#ff4f00] cursor-pointer`}
                            defaultValue=""
                          >
                            <option value="">⚡ Charger prédéfini...</option>
                            {predefinedAttributes.map((attr) => (
                              <option key={attr.id} value={attr.id}>
                                {attr.name} ({attr.values.split(",").length} val.)
                              </option>
                            ))}
                          </select>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            const name = prompt("Nom de l'attribut (ex: Taille) :");
                            if (name) {
                              const optionsStr = prompt("Options séparées par des virgules (ex: S, M, L) :");
                              const options = optionsStr ? optionsStr.split(",").map(o => o.trim()).filter(Boolean) : [];
                              const attrs = form.attributes?.attributes || [];
                              set("attributes")({
                                attributes: [...attrs, { name, options, controlType: "default", defaultOption: options[0] || "" }],
                                variationPrices: form.attributes?.variationPrices || []
                              });
                            }
                          }}
                          className="text-[11px] font-bold text-[#ff4f00] hover:underline cursor-pointer"
                        >
                          + Créer manuellement
                        </button>
                      </div>
                    </div>

                    {(form.attributes?.attributes || []).length === 0 ? (
                      <p className={`text-xs ${cls.textFaint} text-center py-2`}>Aucun attribut défini pour ce produit.</p>
                    ) : (
                      <div className="flex flex-col gap-3.5">
                        {(form.attributes?.attributes || []).map((attr, aIdx) => (
                          <div key={aIdx} className={`flex flex-col gap-3 p-3.5 rounded-2xl border ${cls.border} ${theme === "dark" ? "bg-white/[0.02]" : "bg-gray-50"}`}>
                            {/* Header row: Editable Name & Delete */}
                            <div className="flex items-center justify-between gap-3 flex-wrap">
                              <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                                <span className={`text-xs font-bold ${cls.textMuted} shrink-0 uppercase tracking-wider`}>Nom :</span>
                                <input
                                  type="text"
                                  value={attr.name}
                                  onChange={(e) => {
                                    const newName = e.target.value;
                                    const oldName = attr.name;
                                    const newAttrs = [...(form.attributes?.attributes || [])];
                                    newAttrs[aIdx] = { ...newAttrs[aIdx], name: newName };

                                    // Rename key in variationPrices combinations if changed
                                    const newVarPrices = (form.attributes?.variationPrices || []).map((vp) => {
                                      const combination = { ...vp.combination };
                                      if (oldName in combination && oldName !== newName) {
                                        combination[newName] = combination[oldName];
                                        delete combination[oldName];
                                      }
                                      return { ...vp, combination };
                                    });

                                    set("attributes")({
                                      attributes: newAttrs,
                                      variationPrices: newVarPrices
                                    });
                                  }}
                                  placeholder="Nom de l'attribut (ex: Couleur, Taille)"
                                  className={`px-3 py-1.5 text-xs font-bold border rounded-xl ${cls.inputBg} ${cls.border} ${cls.textMain} focus:outline-none focus:border-[#2F3CD9]/50 flex-1`}
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  const attrs = form.attributes?.attributes || [];
                                  set("attributes")({
                                    attributes: attrs.filter((_, idx) => idx !== aIdx),
                                    variationPrices: form.attributes?.variationPrices || []
                                  });
                                }}
                                className="text-red-400 hover:text-red-500 transition-colors text-xs font-bold cursor-pointer shrink-0"
                              >
                                Supprimer
                              </button>
                            </div>
                            
                            {/* Editable Options / Values line */}
                            <div className="flex flex-col gap-1.5">
                              <label className={`text-[11px] font-bold ${cls.textMuted} uppercase tracking-wider`}>
                                Valeurs / Options (séparées par des virgules) :
                              </label>
                              <input
                                type="text"
                                value={attr.options.join(", ")}
                                onChange={(e) => {
                                  const optionsStr = e.target.value;
                                  const newOptions = optionsStr.split(",").map(s => s.trim());
                                  const newAttrs = [...(form.attributes?.attributes || [])];
                                  const currentDefault = newAttrs[aIdx]?.defaultOption;
                                  const validDefault = newOptions.includes(currentDefault || "") ? currentDefault : "";
                                  newAttrs[aIdx] = { ...newAttrs[aIdx], options: newOptions, defaultOption: validDefault };

                                  set("attributes")({
                                    attributes: newAttrs,
                                    variationPrices: form.attributes?.variationPrices || []
                                  });
                                }}
                                placeholder="Ex: Rouge, Bleu, Vert, Jaune"
                                className={`px-3 py-1.5 text-xs border rounded-xl ${cls.inputBg} ${cls.border} ${cls.textMain} focus:outline-none focus:border-[#2F3CD9]/50`}
                              />
                            </div>

                            {/* Control Type & Photo Option Selector */}
                            <div className="flex flex-wrap items-center gap-3 pt-2">
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-semibold ${cls.textMuted}`}>Affichage :</span>
                                <select
                                  value={attr.controlType || "default"}
                                  onChange={(e) => {
                                    const newAttrs = [...(form.attributes?.attributes || [])];
                                    newAttrs[aIdx] = { ...newAttrs[aIdx], controlType: e.target.value };
                                    set("attributes")({
                                      attributes: newAttrs,
                                      variationPrices: form.attributes?.variationPrices || []
                                    });
                                  }}
                                  className={`h-8 text-[11px] border rounded-lg px-2 bg-spoolio-card ${cls.border} ${cls.textMain} outline-none focus:border-[#2F3CD9]/50 cursor-pointer`}
                                >
                                  <option value="default">Défaut (automatique)</option>
                                  <option value="color_swatch">Color Swatch (Bobine de couleur)</option>
                                  <option value="segmented_control">Segmented Control (Onglets)</option>
                                  <option value="chips">Chips (Pastilles simples)</option>
                                  <option value="dropdown">Dropdown (Liste déroulante)</option>
                                  <option value="date_picker">Date Picker (Sélecteur de date)</option>
                                </select>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-semibold ${cls.textMuted} flex items-center gap-1`}>
                                  <Camera className="w-3.5 h-3.5 text-[#ff4f00]" />
                                  Couleur / Option en photo :
                                </span>
                                <select
                                  value={attr.defaultOption || ""}
                                  onChange={(e) => {
                                    const newAttrs = [...(form.attributes?.attributes || [])];
                                    newAttrs[aIdx] = { ...newAttrs[aIdx], defaultOption: e.target.value };
                                    set("attributes")({
                                      attributes: newAttrs,
                                      variationPrices: form.attributes?.variationPrices || []
                                    });
                                  }}
                                  className={`h-8 text-[11px] border rounded-lg px-2.5 bg-spoolio-card ${cls.border} ${cls.textMain} font-bold outline-none focus:border-[#ff4f00] cursor-pointer`}
                                >
                                  <option value="">-- Par défaut (1ère option) --</option>
                                  {attr.options.map((opt) => opt.trim()).filter(Boolean).map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt} {attr.name.toLowerCase().includes("couleur") ? "(Couleur photo)" : "(En photo)"}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 2 : Variations de prix spécifiques */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col gap-0.5">
                        <h4 className={`text-xs font-bold ${cls.textMain} uppercase tracking-wider`}>Prix des Variations Spécifiques</h4>
                        <p className={`text-[11px] ${cls.textMuted}`}>Définissez des prix différents pour des combinaisons d'options.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const attrs = form.attributes?.attributes || [];
                          if (attrs.length === 0) {
                            alert("Veuillez d'abord définir au moins un attribut avec des options.");
                            return;
                          }
                          const defaultComb: Record<string, string> = {};
                          attrs.forEach(a => {
                            defaultComb[a.name] = "";
                          });
                          const vPrices = form.attributes?.variationPrices || [];
                          set("attributes")({
                            attributes: attrs,
                            variationPrices: [...vPrices, { combination: defaultComb, price: "" }]
                          });
                        }}
                        className="text-xs font-bold text-white bg-white/10 border border-white/20 px-3 py-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
                      >
                        + Ajouter une variation de prix
                      </button>
                    </div>

                    {(form.attributes?.variationPrices || []).length === 0 ? (
                      <p className={`text-sm ${cls.textFaint} text-center py-4 bg-black/10 rounded-2xl border ${cls.border}`}>
                        Aucun prix spécifique défini. Toutes les combinaisons utiliseront le prix de base.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {(form.attributes?.variationPrices || []).map((vPrice, vpIdx) => (
                          <div key={vpIdx} className={`flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-2xl ${cls.cardBg} border ${cls.border}`}>
                            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                              {(form.attributes?.attributes || []).map((attr) => (
                                <div key={attr.name} className="flex flex-col gap-1">
                                  <label className="text-[10px] text-white font-semibold uppercase tracking-wider">
                                    {attr.name.replace(/&#039;/g, "'").replace(/&#39;/g, "'")}
                                  </label>
                                  <select
                                    value={vPrice.combination[attr.name] || ""}
                                    onChange={(e) => {
                                      const vPrices = [...(form.attributes?.variationPrices || [])];
                                      vPrices[vpIdx] = {
                                        ...vPrices[vpIdx],
                                        combination: {
                                          ...vPrices[vpIdx].combination,
                                          [attr.name]: e.target.value
                                        }
                                      };
                                      set("attributes")({
                                        attributes: form.attributes?.attributes || [],
                                        variationPrices: vPrices
                                      });
                                    }}
                                    className={`bg-transparent border-b ${theme === "dark" ? "border-white/10" : "border-gray-200"} text-sm ${cls.textMain} pb-1 focus:outline-none focus:border-[#2F3CD9]/50 cursor-pointer`}
                                  >
                                    <option value="" className={theme === "dark" ? "bg-[#131316]" : "bg-white"}>
                                      Tous / N'importe lequel
                                    </option>
                                    {attr.options.map(opt => (
                                      <option key={opt} value={opt} className={theme === "dark" ? "bg-[#131316]" : "bg-white"}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ))}
                            </div>

                            <div className="w-full sm:w-28 flex flex-col gap-1">
                              <label className="text-[10px] text-white font-semibold uppercase tracking-wider">Prix (€)</label>
                              <input
                                type="number"
                                placeholder={form.price || "12.00"}
                                value={vPrice.price}
                                onChange={(e) => {
                                  const vPrices = [...(form.attributes?.variationPrices || [])];
                                  vPrices[vpIdx] = {
                                    ...vPrices[vpIdx],
                                    price: e.target.value
                                  };
                                  set("attributes")({
                                    attributes: form.attributes?.attributes || [],
                                    variationPrices: vPrices
                                  });
                                }}
                                  className={`bg-transparent border-b ${theme === "dark" ? "border-white/10" : "border-gray-200"} text-sm ${cls.textMain} pb-1 focus:outline-none focus:border-[#2F3CD9]/50`}
                              />
                            </div>

                            {/* Image liée */}
                            <div className="relative w-full sm:w-20 flex flex-col gap-1">
                              <label className="text-[10px] text-white font-semibold uppercase tracking-wider">Image</label>
                              <div className="relative">
                                {vPrice.imageSrc ? (
                                  <button
                                    type="button"
                                    onClick={() => setActiveImageDropdownIdx(activeImageDropdownIdx === vpIdx ? null : vpIdx)}
                                    className={`relative w-9 h-9 rounded-lg overflow-hidden border ${cls.border} hover:border-[#ff4f00] transition-colors cursor-pointer`}
                                  >
                                    <img
                                      src={vPrice.imageSrc}
                                      alt="Variante"
                                      className="object-cover w-full h-full"
                                    />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setActiveImageDropdownIdx(activeImageDropdownIdx === vpIdx ? null : vpIdx)}
                                    className={`w-9 h-9 flex items-center justify-center rounded-lg border border-dashed ${cls.border} text-gray-500 hover:text-white hover:border-white/30 transition-colors text-xs font-bold cursor-pointer`}
                                  >
                                    +
                                  </button>
                                )}

                                {activeImageDropdownIdx === vpIdx && (
                                  <>
                                    <div 
                                      className="fixed inset-0 z-40" 
                                      onClick={() => setActiveImageDropdownIdx(null)} 
                                    />
                                    <div className={`absolute bottom-full left-0 mb-2 z-50 w-56 max-h-48 overflow-y-auto p-2 rounded-xl border ${cls.border} ${cls.cardBg} shadow-2xl flex flex-wrap gap-2`}>
                                      {form.images.length === 0 ? (
                                        <p className="text-[10px] text-gray-500 w-full text-center py-2">Aucune image disponible.</p>
                                      ) : (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const vPrices = [...(form.attributes?.variationPrices || [])];
                                              vPrices[vpIdx] = {
                                                ...vPrices[vpIdx],
                                                imageSrc: undefined
                                              };
                                              set("attributes")({
                                                attributes: form.attributes?.attributes || [],
                                                variationPrices: vPrices
                                              });
                                              setActiveImageDropdownIdx(null);
                                            }}
                                            className="w-full text-left text-[10px] text-red-400 hover:text-red-500 hover:bg-red-500/10 p-1.5 rounded-lg transition-colors cursor-pointer mb-1 border-none bg-transparent font-semibold"
                                          >
                                            ❌ Supprimer l'image
                                          </button>
                                          {form.images.map((img, imgIdx) => (
                                            <button
                                              key={img.id ? `var-img-${img.id}-${imgIdx}` : `var-img-${imgIdx}`}
                                              type="button"
                                              onClick={() => {
                                                const vPrices = [...(form.attributes?.variationPrices || [])];
                                                vPrices[vpIdx] = {
                                                  ...vPrices[vpIdx],
                                                  imageSrc: img.src
                                                };
                                                set("attributes")({
                                                  attributes: form.attributes?.attributes || [],
                                                  variationPrices: vPrices
                                                });
                                                setActiveImageDropdownIdx(null);
                                              }}
                                              className={`relative w-10 h-10 rounded-lg overflow-hidden border cursor-pointer hover:scale-105 transition-transform ${
                                                vPrice.imageSrc === img.src ? "border-[#ff4f00]" : "border-transparent"
                                              }`}
                                            >
                                              <img
                                                src={img.src}
                                                alt={img.alt || "Miniature"}
                                                className="object-cover w-full h-full"
                                              />
                                            </button>
                                          ))}
                                        </>
                                      )}
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                const vPrices = form.attributes?.variationPrices || [];
                                set("attributes")({
                                  attributes: form.attributes?.attributes || [],
                                  variationPrices: vPrices.filter((_, idx) => idx !== vpIdx)
                                });
                              }}
                              className="self-end sm:self-center p-2 text-red-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section 3 : Pack complet de toutes les variations (optionnel, 100% manuel) */}
                  {(() => {
                    const eligibleAttrs = (form.attributes?.attributes || []).filter(
                      (a) => a.name && Array.isArray(a.options) && a.options.filter((o) => o.trim()).length >= 2
                    );
                    if (eligibleAttrs.length === 0) return null;

                    const selectedAttr =
                      eligibleAttrs.find((a) => a.name === variationsPack.attributeName) || eligibleAttrs[0];
                    const versionsCount = selectedAttr.options.filter((o) => o.trim()).length;
                    const basePrice = parseFloat(form.price || "0") || 0;
                    const varPrices = form.attributes?.variationPrices || [];
                    const totalUnitValue =
                      Math.round(
                        selectedAttr.options
                          .filter((o) => o.trim())
                          .reduce((acc, opt) => {
                            const matched = varPrices.find(
                              (vp) => vp.combination && vp.combination[selectedAttr.name] === opt
                            );
                            const p = matched && matched.price ? parseFloat(matched.price) : basePrice;
                            return acc + (isNaN(p) ? basePrice : p);
                          }, 0) * 100
                      ) / 100;
                    const savings = Math.max(0, Math.round((totalUnitValue - (variationsPack.price || 0)) * 100) / 100);
                    const fmtEur = (v: number) => `${v.toFixed(2).replace(/\.00$/, "").replace(".", ",")} €`;

                    return (
                      <div className="mt-2 p-4 rounded-2xl border border-orange-200/80 bg-[#FAF9F6] space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-orange-100 border border-orange-200 flex items-center justify-center text-[#FF5500] shrink-0">
                              <Package className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-extrabold text-zinc-950 uppercase tracking-wider">
                                Pack toutes les variations ({versionsCount} versions)
                              </h4>
                              <p className="text-[11px] text-zinc-600">
                                Proposer au client d&apos;ajouter toutes les variations d&apos;un coup à un prix fixe.
                              </p>
                            </div>
                          </div>

                          <label className="relative inline-flex items-center cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={variationsPack.enabled}
                              onChange={(e) => {
                                const nextEnabled = e.target.checked;
                                setVariationsPack((prev) => ({
                                  ...prev,
                                  enabled: nextEnabled,
                                  attributeName: prev.attributeName || selectedAttr.name,
                                  price: prev.price > 0 ? prev.price : Math.max(0, Math.round((totalUnitValue - 2) * 100) / 100),
                                }));
                              }}
                              className="sr-only peer"
                            />
                            <div className="w-10 h-5 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#FF5500]" />
                          </label>
                        </div>

                        {variationsPack.enabled && (
                          <div className="pt-3 border-t border-[#E4E4E0] space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-zinc-700 uppercase tracking-wider">
                                  Prix fixe du pack (€) *
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={variationsPack.price}
                                  onChange={(e) => {
                                    const parsed = parseFloat(e.target.value);
                                    setVariationsPack((prev) => ({
                                      ...prev,
                                      price: isNaN(parsed) ? 0 : parsed,
                                    }));
                                  }}
                                  className="w-full px-3 py-2 text-sm font-mono font-bold rounded-xl bg-white border border-zinc-300 text-zinc-950 focus:outline-none focus:border-[#FF5500]"
                                />
                              </div>

                              {eligibleAttrs.length > 1 && (
                                <div className="space-y-1">
                                  <label className="text-[11px] font-bold text-zinc-700 uppercase tracking-wider">
                                    Attribut packagé
                                  </label>
                                  <select
                                    value={selectedAttr.name}
                                    onChange={(e) =>
                                      setVariationsPack((prev) => ({
                                        ...prev,
                                        attributeName: e.target.value,
                                      }))
                                    }
                                    className="w-full px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-zinc-300 text-zinc-900 focus:outline-none focus:border-[#FF5500]"
                                  >
                                    {eligibleAttrs.map((a) => (
                                      <option key={a.name} value={a.name}>
                                        {a.name} ({a.options.filter((o) => o.trim()).length} versions)
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}

                              <div className={`space-y-1 ${eligibleAttrs.length === 1 ? "sm:col-span-2" : ""}`}>
                                <label className="text-[11px] font-bold text-zinc-700 uppercase tracking-wider">
                                  Titre affiché (optionnel)
                                </label>
                                <input
                                  type="text"
                                  value={variationsPack.label || ""}
                                  onChange={(e) =>
                                    setVariationsPack((prev) => ({
                                      ...prev,
                                      label: e.target.value,
                                    }))
                                  }
                                  placeholder={`Pack complet — les ${versionsCount} versions`}
                                  className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-zinc-300 text-zinc-900 focus:outline-none focus:border-[#FF5500]"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-[#E4E4E0] text-xs">
                              <span className="text-zinc-600">
                                Cumul à l&apos;unité :{" "}
                                <strong className="font-mono text-zinc-900">{fmtEur(totalUnitValue)}</strong>
                                {savings > 0 ? (
                                  <>
                                    {" "}→{" "}
                                    <span className="font-bold text-emerald-700">
                                      Économie client : {fmtEur(savings)}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-amber-600 ml-1.5">(aucune économie)</span>
                                )}
                              </span>
                              <span className="font-mono text-[11px] text-zinc-500">
                                Bouton : « Ajouter les {versionsCount} versions au panier - {fmtEur(variationsPack.price || 0)} »
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Option Vase Étanche (simple ou variable) */}
              {(() => {
                const basePrice = parseFloat(String(form.price || "0").replace(",", ".")) || 0;
                const extra = Number(waterproofOption.extraPrice) || 0;
                const fmtEur = (v: number) => `${v.toFixed(2).replace(/\.00$/, "").replace(".", ",")} €`;
                return (
                  <div className="p-4 rounded-2xl border border-sky-200/90 bg-[#FAF9F6] space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-sky-100 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
                          <Droplets className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-extrabold text-zinc-950 uppercase tracking-wider">
                            Option Vase Étanche (+{fmtEur(extra)})
                          </h4>
                          <p className="text-[11px] text-zinc-600">
                            Proposer le choix entre version standard (fine, non étanche) et version étanche (résine / parois renforcées).
                          </p>
                        </div>
                      </div>

                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={waterproofOption.enabled}
                          onChange={(e) => {
                            const nextEnabled = e.target.checked;
                            setWaterproofOption((prev) => ({
                              ...prev,
                              enabled: nextEnabled,
                              extraPrice:
                                prev.extraPrice > 0
                                  ? prev.extraPrice
                                  : DEFAULT_WATERPROOF_OPTION.extraPrice,
                            }));
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#FF5500]" />
                      </label>
                    </div>

                    {waterproofOption.enabled && (
                      <div className="pt-3 border-t border-[#E4E4E0] space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-zinc-700 uppercase tracking-wider">
                              Supplément étanche (€) *
                            </label>
                            <input
                              type="number"
                              step="0.50"
                              min="0"
                              value={waterproofOption.extraPrice}
                              onChange={(e) => {
                                const parsed = parseFloat(e.target.value);
                                setWaterproofOption((prev) => ({
                                  ...prev,
                                  extraPrice: isNaN(parsed) ? 0 : parsed,
                                }));
                              }}
                              className="w-full px-3 py-2 text-sm font-mono font-bold rounded-xl bg-white border border-zinc-300 text-zinc-950 focus:outline-none focus:border-[#FF5500]"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-zinc-700 uppercase tracking-wider">
                              Texte standard (optionnel)
                            </label>
                            <input
                              type="text"
                              value={waterproofOption.standardDescription || ""}
                              onChange={(e) =>
                                setWaterproofOption((prev) => ({
                                  ...prev,
                                  standardDescription: e.target.value,
                                }))
                              }
                              placeholder={DEFAULT_WATERPROOF_OPTION.standardDescription}
                              className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-zinc-300 text-zinc-900 focus:outline-none focus:border-[#FF5500]"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-zinc-700 uppercase tracking-wider">
                              Texte étanche (optionnel)
                            </label>
                            <input
                              type="text"
                              value={waterproofOption.waterproofDescription || ""}
                              onChange={(e) =>
                                setWaterproofOption((prev) => ({
                                  ...prev,
                                  waterproofDescription: e.target.value,
                                }))
                              }
                              placeholder={DEFAULT_WATERPROOF_OPTION.waterproofDescription}
                              className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-zinc-300 text-zinc-900 focus:outline-none focus:border-[#FF5500]"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-[#E4E4E0] text-xs">
                          <span className="text-zinc-600">
                            Aperçu client : Standard{" "}
                            <strong className="font-mono text-zinc-900">{fmtEur(basePrice)}</strong>
                            {" "}→{" "}
                            Étanche{" "}
                            <strong className="font-mono text-[#FF5500]">{fmtEur(basePrice + extra)}</strong>
                          </span>
                          <span className="font-mono text-[11px] text-zinc-500">
                            Affiché dans le panier &amp; les commandes
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="flex flex-col gap-4 pt-4 border-t border-white/5">
                {/* Toggle Limiter le stock */}
                <div className="flex items-center justify-between">
                  <div className="flex flex-col gap-0.5">
                    <span className={`text-xs font-semibold ${cls.textMain} uppercase tracking-wider`}>Stock limité à XX exemplaires</span>
                    <span className={`text-[11px] ${cls.textMuted}`}>Par défaut, le produit est fabriqué à la demande. Cochez cette case pour imposer une limite exacte.</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.stock >= 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          set("stock")(10); // default limited quantity
                        } else {
                          set("stock")(-1); // fabricated on demand / unlimited
                        }
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2F3CD9]"></div>
                  </label>
                </div>

                {/* If stock limit is enabled (stock >= 0) */}
                {form.stock >= 0 ? (
                  <InputField
                    label="Nombre d'exemplaires maximum"
                    value={String(form.stock)}
                    onChange={(v) => set("stock")(parseInt(v) || 0)}
                    type="number"
                    placeholder="Ex: 5"
                    inputBg={cls.inputBg}
                    border={cls.border}
                    textMain={cls.textMain}
                    textMuted={cls.textMuted}
                  />
                ) : (
                  /* If on-demand / unlimited (stock < 0) */
                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                    <div className="flex flex-col gap-0.5">
                      <span className={`text-xs font-semibold ${cls.textMain} uppercase tracking-wider`}>Disponible à la vente</span>
                      <span className={`text-[11px] ${cls.textMuted}`}>Fabriqué à la demande. Décocher pour marquer le produit comme temporairement indisponible.</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.stock === -1}
                        onChange={(e) => {
                          if (e.target.checked) {
                            set("stock")(-1); // available
                          } else {
                            set("stock")(0); // mark unavailable
                          }
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2F3CD9]"></div>
                    </label>
                  </div>
                )}
              </div>
            </SectionCard>

            {/* Caractéristiques Techniques (Taille, Poids, Matière, Autre) */}
            <SectionCard
              title="Caractéristiques Techniques (Fiche Produit)"
              icon={<Ruler className="w-5 h-5 text-[#ff4f00]" />}
              cardBg={cls.cardBg}
              border={cls.border}
              textMain={cls.textMain}
            >
              <div className="flex flex-col gap-4">
                <div className={`p-3.5 rounded-xl border ${cls.border} ${cls.inputBg} flex flex-col gap-1 text-xs`}>
                  <p className={`font-semibold ${cls.textMain}`}>
                    ℹ️ Renseignez ici les dimensions et spécifications réelles de ce modèle.
                  </p>
                  <p className={`text-[11px] ${cls.textMuted}`}>
                    Si vous ne renseignez pas ces caractéristiques, la fiche produit affichera un bloc invitant le client à <strong>« Demander les caractéristiques »</strong>, le redirigeant vers la page contact avec un message prérempli.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Taille / Dimensions */}
                  <div className="flex flex-col gap-1.5">
                    <label className={`text-xs font-bold ${cls.textMain} flex items-center gap-1.5`}>
                      <span>📐</span>
                      <span>Taille / Dimensions :</span>
                    </label>
                    <input
                      type="text"
                      value={form.technicalSpecs?.dimensions || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          technicalSpecs: {
                            ...(prev.technicalSpecs || {}),
                            dimensions: e.target.value,
                          },
                        }))
                      }
                      placeholder="Ex: 12 × 8 × 5 cm ou 60 mm"
                      className={`h-11 px-3.5 text-xs font-medium border rounded-xl ${cls.inputBg} ${cls.border} ${cls.textMain} focus:outline-none focus:border-[#ff4f00]`}
                    />
                  </div>

                  {/* Poids */}
                  <div className="flex flex-col gap-1.5">
                    <label className={`text-xs font-bold ${cls.textMain} flex items-center gap-1.5`}>
                      <span>⚖️</span>
                      <span>Poids :</span>
                    </label>
                    <input
                      type="text"
                      value={form.technicalSpecs?.weight || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          technicalSpecs: {
                            ...(prev.technicalSpecs || {}),
                            weight: e.target.value,
                          },
                        }))
                      }
                      placeholder="Ex: 45 g ou 120 g"
                      className={`h-11 px-3.5 text-xs font-medium border rounded-xl ${cls.inputBg} ${cls.border} ${cls.textMain} focus:outline-none focus:border-[#ff4f00]`}
                    />
                  </div>

                  {/* Matière */}
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className={`text-xs font-bold ${cls.textMain} flex items-center gap-1.5`}>
                      <span>🌱</span>
                      <span>Matière &amp; Fabrication :</span>
                    </label>
                    <input
                      type="text"
                      value={form.technicalSpecs?.material || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          technicalSpecs: {
                            ...(prev.technicalSpecs || {}),
                            material: e.target.value,
                          },
                        }))
                      }
                      placeholder="Ex: PLA Biosourcé (amidon de maïs) • Imprimé à Comines (59)"
                      className={`h-11 px-3.5 text-xs font-medium border rounded-xl ${cls.inputBg} ${cls.border} ${cls.textMain} focus:outline-none focus:border-[#ff4f00]`}
                    />
                  </div>

                  {/* Autre / Spécificités */}
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className={`text-xs font-bold ${cls.textMain} flex items-center gap-1.5`}>
                      <span>ℹ️</span>
                      <span>Autre (Étanchéité, entretien, spécificités d&apos;usage...) :</span>
                    </label>
                    <textarea
                      rows={2}
                      value={form.technicalSpecs?.other || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          technicalSpecs: {
                            ...(prev.technicalSpecs || {}),
                            other: e.target.value,
                          },
                        }))
                      }
                      placeholder="Ex: Non étanche, ne pas exposer à plus de 50°C, ne pas passer au lave-vaisselle."
                      className={`p-3 text-xs font-medium border rounded-xl ${cls.inputBg} ${cls.border} ${cls.textMain} focus:outline-none focus:border-[#ff4f00] resize-y`}
                    />
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* 5. Tags */}
            <SectionCard
              title="Tags produit"
              icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>}
              cardBg={cls.cardBg} border={cls.border} textMain={cls.textMain}
            >
              <div className="flex flex-col gap-1.5">
                <p className={`text-xs ${cls.textMuted}`}>Les tags permettent aux clients de naviguer et filtrer les produits.</p>
                <div className="p-2.5 rounded-xl bg-[#2F3CD9]/10 border border-[#2F3CD9]/30 text-[11px] text-[#2F3CD9] font-medium flex items-start gap-2">
                  <span className="text-base">✨</span>
                  <span><strong>Astuce rapide :</strong> Collez directement toute votre liste de tags séparés par des virgules ou retours à la ligne, ils seront <strong>découpés et créés automatiquement !</strong></span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {form.tags.map((tag) => (
                  <span
                    key={tag}
                    className="flex items-center gap-1.5 text-xs font-semibold bg-white/10 text-white border border-white/20 px-3 py-1 rounded-full"
                  >
                    {tag}
                    <button onClick={() => removeTag(tag)} className="text-white/60 hover:text-white transition-colors cursor-pointer">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  value={newTag}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.includes(",") || val.includes(";") || val.includes("\n") || val.includes("|")) {
                      addTag(val);
                    } else {
                      setNewTag(val);
                    }
                  }}
                  onPaste={(e) => {
                    const pastedText = e.clipboardData.getData("text");
                    if (pastedText && (pastedText.includes(",") || pastedText.includes(";") || pastedText.includes("\n") || pastedText.includes("|"))) {
                      e.preventDefault();
                      addTag(pastedText);
                    }
                  }}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                  placeholder="Coller ou saisir des tags (ex: tag1, tag2, tag3)…"
                  className={`flex-1 ${cls.inputBg} border ${cls.border} rounded-xl px-4 py-2.5 text-sm ${cls.textMain} placeholder-gray-400 focus:outline-none focus:border-[#2F3CD9]/50 transition-colors`}
                />
                <button
                  onClick={() => addTag()}
                  className="px-4 py-2.5 bg-white text-black hover:bg-white/90 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md shadow-white/5"
                >
                  Ajouter
                </button>
              </div>
            </SectionCard>

            {/* 5 bis. Badge personnalisé sur carte produit */}
            <SectionCard
              title="Badge personnalisé (Carte Produit)"
              icon={<svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>}
              cardBg={cls.cardBg} border={cls.border} textMain={cls.textMain}
            >
              <div className="flex flex-col gap-2.5">
                <p className={`text-xs ${cls.textMuted}`}>
                  Texte du badge affiché en surimpression sur la carte du produit dans la grille (ex: <em>Best-Seller</em>, <em>Coup de cœur</em>, <em>Édition Limitée</em>, <em>Nouveauté</em>, <em>Sur-mesure</em>). Laissez ce champ vide si vous ne souhaitez aucun badge sur ce produit.
                </p>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={form.badge || ""}
                    onChange={(e) => set("badge")(e.target.value)}
                    placeholder="Ex: Coup de cœur, Best-seller, Édition limitée..."
                    className={`flex-1 ${cls.inputBg} border ${cls.border} rounded-xl px-4 py-2.5 text-sm ${cls.textMain} placeholder-gray-400 focus:outline-none focus:border-[#2F3CD9]/50 transition-colors`}
                  />
                  {form.badge && (
                    <button
                      type="button"
                      onClick={() => set("badge")("")}
                      className="px-3 py-2 text-xs font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                    >
                      Effacer
                    </button>
                  )}
                </div>
                {form.badge ? (
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-[11px] ${cls.textMuted}`}>Aperçu sur la carte :</span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase bg-zinc-950/85 text-zinc-100 border border-white/20 shadow-xs">
                      <span>🏷️</span>
                      <span>{form.badge}</span>
                    </span>
                  </div>
                ) : (
                  <span className={`text-[11px] ${cls.textMuted}`}>
                    Aucun badge ne sera affiché sur la carte de ce produit.
                  </span>
                )}
              </div>
            </SectionCard>

            {/* 5 ter. Affichage sur la page d'accueil */}
            <SectionCard
              title="Page d'accueil (La sélection)"
              icon={<svg className="w-5 h-5 text-[#FF5500]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>}
              cardBg={cls.cardBg} border={cls.border} textMain={cls.textMain}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(form.showOnHome)}
                    onChange={(e) => set("showOnHome")(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#FF5500] cursor-pointer"
                  />
                  <div>
                    <span className={`text-sm font-bold ${cls.textMain} block`}>
                      Afficher sur l&apos;accueil
                    </span>
                    <span className={`text-xs ${cls.textMuted}`}>
                      Affiche ce produit dans la section « La sélection » (max 8 produits).
                    </span>
                  </div>
                </label>

                <div className="flex items-center gap-2.5 shrink-0">
                  <label htmlFor="product-home-order" className={`text-xs font-semibold ${cls.textMuted} whitespace-nowrap`}>
                    Ordre sur l&apos;accueil
                  </label>
                  <input
                    id="product-home-order"
                    type="number"
                    min={1}
                    step={1}
                    value={form.homeOrder ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      set("homeOrder")(val === "" ? null : parseInt(val, 10));
                    }}
                    placeholder="1"
                    className={`w-24 ${cls.inputBg} border ${cls.border} rounded-xl px-3 py-2 text-sm text-center font-mono ${cls.textMain} placeholder-gray-400 focus:outline-none focus:border-[#FF5500] transition-colors`}
                  />
                </div>
              </div>
            </SectionCard>

            {/* 6. SEO */}
            <SectionCard
              title="SEO & Référencement"
              icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>}
              cardBg={cls.cardBg} border={cls.border} textMain={cls.textMain}
              action={
                <button
                  type="button"
                  onClick={handleGenerateSeoOnly}
                  disabled={isGeneratingSeo || isGenerating}
                  className={`flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full transition-colors cursor-pointer disabled:opacity-50 border ${
                    theme === "dark"
                      ? "text-purple-300 bg-purple-500/15 hover:bg-purple-500/25 border-purple-500/30"
                      : "text-purple-700 bg-purple-50 hover:bg-purple-100 border-purple-200"
                  }`}
                >
                  <svg className={`w-3.5 h-3.5 ${isGeneratingSeo ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    {isGeneratingSeo ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    )}
                  </svg>
                  {isGeneratingSeo ? "Génération SEO..." : "✨ Générer SEO (IA)"}
                </button>
              }
            >
              {/* Score indicator */}
              <div className={`flex items-center gap-4 p-4 ${cls.inputBg} border ${cls.border} rounded-2xl`}>
                <div className="relative w-16 h-16 shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="14" fill="none" stroke={theme === "dark" ? "#1e1e2a" : "#e2e2ea"} strokeWidth="3" />
                    <circle
                      cx="18" cy="18" r="14" fill="none"
                      stroke={seoColor} strokeWidth="3"
                      strokeDasharray={`${(seoScore / 100) * 87.96} 87.96`}
                      strokeLinecap="round"
                      style={{ transition: "stroke-dasharray 0.5s ease" }}
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-black" style={{ color: seoColor }}>
                    {seoScore}
                  </span>
                </div>
                <div>
                  <p className={`text-sm font-bold ${cls.textMain}`}>Score SEO : {seoScore}/100</p>
                  <p className={`text-xs ${cls.textMuted} mt-0.5`}>
                    {seoScore >= 75 ? "🟢 Excellent ! Ce produit est bien optimisé." : seoScore >= 50 ? "🟡 Correct. Enrichissez les descriptions." : "🔴 Faible. Remplissez tous les champs."}
                  </p>
                </div>
              </div>

              {/* Checklist d'Optimisation SEO */}
              <div className="flex flex-col gap-2 pt-2.5 border-t border-white/5 text-[11px] font-sans">
                <span className={`font-semibold ${cls.textMuted} uppercase tracking-wider text-[10px]`}>Checklist d'Optimisation</span>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className={form.name.length >= 10 ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                      {form.name.length >= 10 ? "✓" : "✗"}
                    </span>
                    <span className={cls.textMuted}>Nom du produit de taille suffisante (&gt;= 10 car.)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={form.shortDescription.replace(/<[^>]+>/g, "").length >= 50 ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                      {form.shortDescription.replace(/<[^>]+>/g, "").length >= 50 ? "✓" : "✗"}
                    </span>
                    <span className={cls.textMuted}>Description courte assez riche (&gt;= 50 car.)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={form.description.replace(/<[^>]+>/g, "").length >= 200 ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                      {form.description.replace(/<[^>]+>/g, "").length >= 200 ? "✓" : "✗"}
                    </span>
                    <span className={cls.textMuted}>Description longue détaillée (&gt;= 200 car.)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={(form.metaTitle || "").length >= 30 && (form.metaTitle || "").length <= 60 ? "text-emerald-400 font-bold" : "text-yellow-500 font-bold"}>
                      {(form.metaTitle || "").length >= 30 && (form.metaTitle || "").length <= 60 ? "✓" : "✗"}
                    </span>
                    <span className={cls.textMuted}>Titre SEO optimal (entre 30 et 60 car.)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={(form.metaDescription || "").length >= 100 && (form.metaDescription || "").length <= 160 ? "text-emerald-400 font-bold" : "text-yellow-500 font-bold"}>
                      {(form.metaDescription || "").length >= 100 && (form.metaDescription || "").length <= 160 ? "✓" : "✗"}
                    </span>
                    <span className={cls.textMuted}>Méta description optimale (entre 100 et 160 car.)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={form.tags.length >= 3 ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                      {form.tags.length >= 3 ? "✓" : "✗"}
                    </span>
                    <span className={cls.textMuted}>Au moins 3 tags pour le maillage (actuel : {form.tags.length})</span>
                  </div>
                </div>
              </div>

              {/* AI SEO Recommendations */}
              {aiSeoAdvice.length > 0 && (
                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl flex flex-col gap-1 text-[11px] font-sans">
                  <span className={`font-bold flex items-center gap-1 ${cls.textMain}`}>💡 Conseils personnalisés de l'IA :</span>
                  <ul className="list-disc pl-4 space-y-1 text-gray-400 mt-1">
                    {aiSeoAdvice.map((advice, idx) => (
                      <li key={idx}>{advice}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Bannière Génération SEO IA */}
              <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                theme === "dark"
                  ? "bg-purple-950/20 border-purple-500/20 text-purple-200"
                  : "bg-purple-50/70 border-purple-200 text-purple-900"
              }`}>
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-xl shrink-0 ${theme === "dark" ? "bg-purple-500/20 text-purple-300" : "bg-purple-100 text-purple-700"}`}>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <div>
                    <p className={`text-xs font-bold ${cls.textMain}`}>Génération SEO automatique par l'IA</p>
                    <p className={`text-[11px] ${cls.textMuted} mt-0.5`}>
                      Générez en 1 clic un Meta Title optimisé (30-60 car.) et une Meta Description vendeuse (100-160 car.) pour Google.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={handleGenerateSeoOnly}
                    disabled={isGeneratingSeo || isGenerating}
                    className="px-3.5 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition-all cursor-pointer shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isGeneratingSeo ? (
                      <>
                        <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Génération...
                      </>
                    ) : (
                      <>
                        <span>✨</span>
                        <span>Générer le SEO</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!form.name.trim()) {
                        alert("Veuillez saisir le nom du produit avant d'ouvrir l'assistant.");
                        return;
                      }
                      setIsAiModalOpen(true);
                    }}
                    title="Ouvrir l'assistant IA avec questions guidées"
                    className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                      theme === "dark"
                        ? "border-purple-500/30 text-purple-300 hover:bg-purple-500/10"
                        : "border-purple-200 text-purple-700 bg-white hover:bg-purple-50"
                    }`}
                  >
                    Assistant guidé
                  </button>
                </div>
              </div>

              <InputField
                label={`Meta title (${form.metaTitle.length}/60 car.)`}
                value={form.metaTitle}
                onChange={(v) => set("metaTitle")(v)}
                placeholder="Titre SEO de la page produit"
                inputBg={cls.inputBg} border={cls.border} textMain={cls.textMain} textMuted={cls.textMuted}
              />
              <TextareaField
                label={`Meta description (${form.metaDescription.length}/160 car.)`}
                value={form.metaDescription}
                onChange={(v) => set("metaDescription")(v)}
                placeholder="Description affichée dans les résultats Google…"
                rows={3}
                inputBg={cls.inputBg} border={cls.border} textMain={cls.textMain} textMuted={cls.textMuted}
              />

              {/* Google preview */}
              {(form.metaTitle || form.metaDescription) && (
                <div className="bg-white rounded-xl p-4 border border-[#e2e2e9]">
                  <p className="text-[11px] text-gray-400 mb-2 uppercase tracking-widest font-semibold">Aperçu Google</p>
                  <p className="text-[#1a0dab] text-base font-medium leading-snug hover:underline cursor-pointer">
                    {form.metaTitle || form.name || "Titre du produit"}
                  </p>
                  <p className="text-[#006621] text-xs mt-0.5">spoolio.fr › product › {form.slug || "slug"}</p>
                  <p className="text-[#545454] text-sm mt-1 leading-snug line-clamp-2">
                    {form.metaDescription || "Description du produit…"}
                  </p>
                </div>
              )}
            </SectionCard>
          </div>

          {/* Right column - sticky sidebar */}
          <div className="lg:col-span-1 space-y-4">
            {/* Product summary card */}
            <div className={`${cls.cardBg} rounded-3xl p-5 sticky top-6 space-y-4 transition-all duration-300 ${
              form.status === "publish"
                ? "border-2 border-emerald-500 ring-4 ring-emerald-500/10 shadow-lg shadow-emerald-500/5"
                : `border ${cls.border}`
            }`}>
              <div className="flex items-center justify-between">
                <h3 className={`text-xs font-bold ${cls.textMuted} uppercase tracking-widest`}>Récapitulatif</h3>
                {form.status === "publish" ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    Publié
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-500 border border-gray-200">
                    Brouillon
                  </span>
                )}
              </div>

              {form.images[0] && (
                <div className={`relative aspect-square rounded-2xl overflow-hidden ${cls.inputBg} border ${cls.border}`}>
                  <Image src={form.images[0].src} alt={form.images[0].alt} fill className="object-cover" />
                </div>
              )}

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className={`${cls.textMuted}`}>Nom</span>
                  <span className={`font-semibold ${cls.textMain} truncate max-w-[140px]`}>{form.name || "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className={`${cls.textMuted}`}>Catégorie</span>
                  <span className={`${cls.textMain}`}>{form.category || "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className={`${cls.textMuted}`}>Prix</span>
                  <div className="text-right">
                    {form.salePrice ? (
                      <>
                        <span className="text-[#2F3CD9] font-bold">{form.salePrice} €</span>
                        <span className={`${cls.textMuted} line-through text-xs ml-1`}>{form.price} €</span>
                      </>
                    ) : (
                      <span className={`font-bold ${cls.textMain}`}>{form.price || "—"} {form.price && "€"}</span>
                    )}
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className={`${cls.textMuted}`}>Stock</span>
                  <span className={`font-bold ${
                    form.stock === -1
                      ? "text-emerald-400"
                      : form.stock === -2
                      ? "text-orange-400"
                      : form.stock === 0
                      ? "text-red-400"
                      : "text-emerald-400"
                  }`}>
                    {form.stock === -1
                      ? "Illimité"
                      : form.stock === -2
                      ? "Indisponible"
                      : form.stock === 0
                      ? "Rupture"
                      : `${form.stock} unités`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className={`${cls.textMuted}`}>Type</span>
                  <span className={`${cls.textMain} capitalize`}>{form.productType === "simple" ? "Simple" : "Avec variations"}</span>
                </div>
                <div className="flex justify-between">
                  <span className={`${cls.textMuted}`}>Tags</span>
                  <span className={`${cls.textMain}`}>{form.tags.length} tag{form.tags.length !== 1 ? "s" : ""}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className={`${cls.textMuted}`}>Statut</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    form.status === "publish"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-gray-100 text-gray-600 border border-gray-200"
                  }`}>
                    {form.status === "publish" ? "● Publié" : "○ Brouillon"}
                  </span>
                </div>
              </div>

              {/* SEO mini score */}
              <div className={`pt-3 border-t ${cls.border}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-xs ${cls.textMuted}`}>Score SEO</span>
                  <span className="text-xs font-bold" style={{ color: seoColor }}>{seoScore}/100</span>
                </div>
                <div className={`h-1.5 ${theme === "dark" ? "bg-[#1e1e2a]" : "bg-gray-150"} rounded-full overflow-hidden`}>
                  <div className="h-full rounded-full transition-all" style={{ width: `${seoScore}%`, background: seoColor }} />
                </div>
              </div>

              {/* Link to front-end product page */}
              {!isNew && form.slug && (
                <a
                  href={`/product/${form.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border ${cls.border} text-xs font-semibold ${cls.textMuted} hover:${cls.textMain} ${theme === "dark" ? "hover:border-white/20" : "hover:border-gray-400"} transition-all`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  Voir sur le site
                </a>
              )}
            </div>
          </div>
        </div>

        {isAiModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className={`${cls.cardBg} border ${cls.border} rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden transition-all flex flex-col max-h-[90vh]`}>
              {/* Header */}
              <div className={`p-6 border-b ${cls.border} flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-[#2F3CD9]/10 text-[#2F3CD9] rounded-xl">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className={`text-base font-black ${cls.textMain}`}>Optimisation avec l'IA</h3>
                    <p className={`text-[11px] ${cls.textMuted}`}>Guidez l'IA pour obtenir une description humaine et percutante.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAiModalOpen(false)}
                  className={`p-1.5 rounded-lg hover:${theme === "dark" ? "bg-white/10" : "bg-gray-100"} transition-colors ${cls.textMuted}`}
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Questions Form */}
              <div className="p-6 flex-1 overflow-y-auto flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className={`text-[11px] font-bold ${cls.textMuted} uppercase tracking-wider`}>1. À quoi sert ce produit ? (Usage & Utilité)</label>
                  <textarea
                    value={aiUse}
                    onChange={(e) => setAiUse(e.target.value)}
                    placeholder="Ex: Ranger des bobines de PLA verticalement, caler un smartphone sur un bureau…"
                    rows={2}
                    className={`w-full text-xs px-3 py-2.5 rounded-xl border ${cls.border} ${cls.inputBg} ${cls.textMain} focus:outline-none focus:border-[#2F3CD9] transition-all resize-none`}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={`text-[11px] font-bold ${cls.textMuted} uppercase tracking-wider`}>2. Quels sont ses principaux points forts ? (Caractéristiques clés)</label>
                  <textarea
                    value={aiFeatures}
                    onChange={(e) => setAiFeatures(e.target.value)}
                    placeholder="Ex: Stable et robuste, impression éco-responsable locale, design minimaliste et industriel…"
                    rows={2}
                    className={`w-full text-xs px-3 py-2.5 rounded-xl border ${cls.border} ${cls.inputBg} ${cls.textMain} focus:outline-none focus:border-[#2F3CD9] transition-all resize-none`}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={`text-[11px] font-bold ${cls.textMuted} uppercase tracking-wider`}>3. Pour qui est-il idéal ? (Cible / Public)</label>
                  <textarea
                    value={aiTarget}
                    onChange={(e) => setAiTarget(e.target.value)}
                    placeholder="Ex: Les makers d'impression 3D, les personnes voulant un bureau bien rangé, les geeks…"
                    rows={2}
                    className={`w-full text-xs px-3 py-2.5 rounded-xl border ${cls.border} ${cls.inputBg} ${cls.textMain} focus:outline-none focus:border-[#2F3CD9] transition-all resize-none`}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={`text-[11px] font-bold ${cls.textMuted} uppercase tracking-wider`}>4. Y a-t-il des détails spécifiques ou précautions ? (Optionnel)</label>
                  <textarea
                    value={aiDetails}
                    onChange={(e) => setAiDetails(e.target.value)}
                    placeholder="Ex: Ne pas laisser en plein soleil (>60°C), compatible avec toutes les marques de bobines standard…"
                    rows={2}
                    className={`w-full text-xs px-3 py-2.5 rounded-xl border ${cls.border} ${cls.inputBg} ${cls.textMain} focus:outline-none focus:border-[#2F3CD9] transition-all resize-none`}
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className={`p-6 border-t ${cls.border} flex items-center justify-end gap-3`}>
                <button
                  type="button"
                  onClick={() => setIsAiModalOpen(false)}
                  className={`px-4 py-2 text-xs font-semibold rounded-xl border ${cls.border} ${cls.textMuted} hover:${cls.textMain} hover:${theme === "dark" ? "bg-white/5" : "bg-gray-50"} transition-all cursor-pointer`}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleGenerateDescription}
                  className="px-5 py-2 text-xs font-bold text-white bg-[#2F3CD9] hover:bg-[#202bb8] rounded-xl transition-all cursor-pointer shadow-lg shadow-[#2F3CD9]/20"
                >
                  Générer la description 🚀
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
