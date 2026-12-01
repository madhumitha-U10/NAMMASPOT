import { supabase, isSupabaseConfigured, isProductionConfigurationError, uploadSellerMedia, getSellerStorageUsage } from "./supabase";
import { seedSellers, categoryNames } from "./seed";

export { isSupabaseConfigured, isProductionConfigurationError, uploadSellerMedia, getSellerStorageUsage };

export class BackendNotConfiguredError extends Error {
  constructor() {
    super("NammaSpot backend is not configured.");
    this.name = "BackendNotConfiguredError";
  }
}

const DEMO_KEY = "nammaspot-demo-state";
const CURRENT_USER_KEY = "nammaspot-demo-user";

function text(v, max = 1000) {
  return String(v ?? "").replace(/[<>]/g, "").trim().slice(0, max);
}

function uid(prefix = "demo") {
  return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

function seedState() {
  const sellers = seedSellers.map((seller) => ({
    ...seller,
    id: seller.id,
    slug: seller.slug,
    name: seller.name || seller.business_name,
    business_name: seller.name || seller.business_name,
    location: seller.location || seller.location_text || "Chennai",
    city: seller.city || "Chennai",
    phone: seller.phone || "",
    products: (seller.products || []).map((p) => ({ ...p, available: p.available ?? true })),
    verification_status: seller.verification_status || seller.status || "approved",
  }));
  return {
    users: [],
    sellers,
    products: sellers.flatMap((s) => (s.products || []).map((p) => ({ ...p, seller_id: s.id }))),
    enquiries: [],
    favourites: [],
    categories: [...categoryNames],
  };
}

function demoState() {
  if (import.meta.env.PROD) throw new BackendNotConfiguredError();
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.sellers && parsed.categories) return parsed;
    }
  } catch {}
  const initial = seedState();
  localStorage.setItem(DEMO_KEY, JSON.stringify(initial));
  return initial;
}

function saveDemo(state) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(state));
  return state;
}

function currentDemoUser() {
  if (import.meta.env.PROD) {
    try { localStorage.removeItem(CURRENT_USER_KEY); } catch {}
    return null;
  }
  try { return JSON.parse(localStorage.getItem(CURRENT_USER_KEY) || "null"); } catch { return null; }
}

function setCurrentDemoUser(user) {
  if (user) localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(CURRENT_USER_KEY);
}

const COMMON_PASSWORDS = new Set([
  "password","password123","password1234","12345678","123456789",
  "qwerty123","qwertyui","admin123","welcome123","letmein123",
  "nammaspot","nammaspot123"
]);

export function validatePassword(password, context = {}) {
  const value = String(password || "");
  if (value.length < 10) throw new Error("Password must be at least 10 characters.");
  if (value.length > 128) throw new Error("Password must be 128 characters or fewer.");
  if (/\s/.test(value)) throw new Error("Password cannot contain spaces.");
  if (!/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/[0-9]/.test(value) || !/[^A-Za-z0-9]/.test(value)) {
    throw new Error("Use uppercase, lowercase, a number and a symbol in your password.");
  }
  const lowered = value.toLowerCase();
  if (COMMON_PASSWORDS.has(lowered)) throw new Error("Choose a less common password.");
  for (const candidate of [context.nammaspotId, context.email, context.name, context.businessName]) {
    const part = String(candidate || "").trim().toLowerCase();
    if (part.length >= 4 && lowered.includes(part)) {
      throw new Error("Password must not contain your NammaSpot ID, email or name.");
    }
  }
  return true;
}

function needBackend() {
  if (!supabase) throw new BackendNotConfiguredError();
  return supabase;
}

function productsOf(rows = []) {
  return rows.map((p) => ({
    id: p.id,
    name: p.product_name || p.name,
    description: p.description ?? "",
    price: Number(p.price ?? 0),
    available: Boolean(p.availability ?? p.available),
    image_url: p.image_url ?? "",
    images: Array.isArray(p.product_images) ? p.product_images.map((x) => ({
      id: x.id,
      image_url: x.image_url,
      sort_order: Number(x.sort_order || 0),
    })) : [],
    category_id: p.category_id ?? null,
    created_at: p.created_at ?? null,
    seller_id: p.seller_id,
    featured: Boolean(p.featured),
    subcategory_id: p.subcategory_id ?? null,
  }));
}

function sellerOf(row) {
  return {
    id: row.id,
    created_at: row.created_at ?? null,
    nammaspot_id: row.nammaspot_id ?? "",
    slug: row.slug,
    name: row.business_name || row.name,
    business_name: row.business_name || row.name,
    owner_name: row.owner_name ?? "",
    category: row.category?.name ?? row.category ?? "Local",
    category_id: row.category_id ?? "",
    location: row.location ?? row.location_text ?? row.city ?? "Chennai",
    location_url: row.location_url ?? "",
    city: row.city ?? "Chennai",
    description: row.description ?? "",
    phone: row.contact ?? row.phone ?? "",
    whatsapp_phone: row.whatsapp_phone ?? "",
    instagram_url: row.instagram_url ?? "",
    profile_image_url: row.profile_image_url ?? "",
    cover_image_url: row.cover_image_url ?? "",
    opening_time: row.opening_time ?? "",
    closing_time: row.closing_time ?? "",
    featured: Boolean(row.featured),
    verified: Boolean(row.verified),
    verification_status: row.verification_status ?? "pending",
    products: productsOf(row.products ?? []),
  };
}

const sellerSelect = "id,nammaspot_id,slug,business_name,owner_name,location,location_url,city,description,contact,whatsapp_phone,instagram_url,profile_image_url,cover_image_url,opening_time,closing_time,featured,verified,verification_status,category:categories(id,name),products(id,seller_id,product_name,description,price,availability,image_url,category_id,created_at)";

function getBrowserGuestLikeId() {
  if (typeof window === "undefined") return null;
  const storageKey = "nammaspot-guest-like-id";
  try {
    let guestId = window.localStorage.getItem(storageKey);
    if (!guestId) {
      guestId = window.crypto?.randomUUID?.();
      if (!guestId && window.crypto?.getRandomValues) {
        const bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        guestId = [...bytes].map((value, index) => ([4, 6, 8, 10].includes(index) ? "-" : "") + value.toString(16).padStart(2, "0")).join("");
      }
      if (!guestId) throw new Error("This browser cannot create a secure guest session.");
      window.localStorage.setItem(storageKey, guestId);
    }
    return guestId;
  } catch {
    throw new Error("Guest likes need browser storage enabled. Please allow site storage and try again.");
  }
}

export async function getContentLikeData(sellerIds = [], productIds = []) {
  const sellerList = [...new Set(sellerIds.filter(Boolean))];
  const productList = [...new Set(productIds.filter(Boolean))];
  if (!supabase || (!sellerList.length && !productList.length)) return { sellerCounts: {}, productCounts: {}, likedSellers: [], likedProducts: [] };
  const client = needBackend();
  const [{ data: counts, error: countError }, sessionResult] = await Promise.all([
    client.from("seller_content_like_counts").select("target_type,target_id,like_count").in("target_id", [...sellerList, ...productList]),
    client.auth.getSession()
  ]);
  if (countError) throw countError;
  const sellerCounts = {}, productCounts = {};
  (counts || []).forEach((row) => {
    if (row.target_type === "seller" && sellerList.includes(row.target_id)) sellerCounts[row.target_id] = Number(row.like_count || 0);
    if (row.target_type === "product" && productList.includes(row.target_id)) productCounts[row.target_id] = Number(row.like_count || 0);
  });
  const session = sessionResult.data?.session;
  let likedSellers = [], likedProducts = [];
  if (session?.user) {
    let query = client.from("seller_content_likes").select("seller_id,product_id").eq("user_id", session.user.id);
    const clauses = [];
    if (sellerList.length) clauses.push("seller_id.in.(" + sellerList.join(",") + ")");
    if (productList.length) clauses.push("product_id.in.(" + productList.join(",") + ")");
    if (clauses.length) query = query.or(clauses.join(","));
    const { data, error } = await query;
    if (error) throw error;
    likedSellers = (data || []).map((row) => row.seller_id).filter(Boolean);
    likedProducts = (data || []).map((row) => row.product_id).filter(Boolean);
  } else {
    const guestId = getBrowserGuestLikeId();
    const { data, error } = await client.functions.invoke("guest-content-likes", {
      body: { action: "list", guestId, sellerIds: sellerList, productIds: productList }
    });
    if (error) throw error;
    likedSellers = data?.likedSellers || [];
    likedProducts = data?.likedProducts || [];
  }
  return { sellerCounts, productCounts, likedSellers, likedProducts };
}

export async function toggleContentLike({ sellerId = null, productId = null, liked = false }) {
  if (!sellerId && !productId) throw new Error("Choose a seller or product to like.");
  if (sellerId && productId) throw new Error("Like one item at a time.");
  const client = needBackend();
  const { data: sessionResult } = await client.auth.getSession();
  const session = sessionResult.session;
  if (session?.user) {
    let query = client.from("seller_content_likes").delete().eq("user_id", session.user.id);
    if (liked) {
      query = sellerId ? query.eq("seller_id", sellerId) : query.eq("product_id", productId);
      const { error } = await query;
      if (error) throw error;
      return false;
    }
    const { error } = await client.from("seller_content_likes").insert({
      user_id: session.user.id,
      seller_id: sellerId,
      product_id: productId
    });
    if (error && error.code !== "23505") throw error;
    return true;
  }

  const guestId = getBrowserGuestLikeId();
  const { data, error } = await client.functions.invoke("guest-content-likes", {
    body: {
      action: "toggle",
      guestId,
      targetType: sellerId ? "seller" : "product",
      targetId: sellerId || productId,
      liked: Boolean(liked)
    }
  });
  if (error) {
    if (error.context && typeof error.context.clone === "function") {
      try {
        const body = await error.context.clone().json();
        throw new Error(body?.error || body?.message || error.message);
      } catch (responseError) {
        if (responseError instanceof Error && responseError.message) throw responseError;
      }
    }
    throw error;
  }
  return Boolean(data?.liked);
}

export async function getSellerLikeStats(sellerId, productIds = []) {
  const data = await getContentLikeData([sellerId], productIds);
  return {
    sellerLikes: Number(data.sellerCounts[sellerId] || 0),
    productLikes: data.productCounts,
  };
}

export async function getCategories() {
  if (!supabase) return demoState().categories.map((name) => ({ id: name, name }));
  const { data, error } = await supabase.from("categories").select("id,name").order("name");
  if (error) throw error;
  return data ?? [];
}

export const categoryAliases = {
  "Food & Bakery": ["food", "bakery"],
  "Mehendi": ["henna"],
  "Bridal Makeup": ["makeup", "beauty"],
  "Crochet & Handmade": ["crochet", "handmade", "crafts"],
  "Jewellery": ["jewelry", "accessories", "accessory"],
  "Boutique & Fashion": ["fashion", "boutique"],
  "Home Decor": ["home & decor", "home", "decor"],
  "Gifts": ["gift", "handmade"],
  "Art": ["handmade", "crafts"],
  "Photography": ["photo"],
  "Beauty": ["makeup", "mehendi", "henna"],
  "Services": ["service"],
};

const SEARCH_SYNONYMS = {
  cake: ["cakes", "bakery", "bake"], cakes: ["cake", "bakery"],
  gift: ["gifts", "present", "presents"], gifts: ["gift", "present"],
  crochet: ["crochets", "handmade", "hand made", "croch"],
  mehendi: ["mehandi", "mehndi", "henna"], mehandi: ["mehendi", "mehndi", "henna"],
  mehndi: ["mehendi", "mehandi", "henna"], henna: ["mehendi", "mehandi", "mehndi"],
  jewellery: ["jewelry", "jewelleries", "accessories"], jewelry: ["jewellery", "accessories"],
  tailor: ["tailoring", "boutique", "alteration"], tailoring: ["tailor"],
  flower: ["flowers", "bouquet", "poo"], flowers: ["flower", "bouquet"],
  handmade: ["hand made", "craft", "crafts", "artisan"],
  makeup: ["make up", "bridal makeup", "beauty"],
  photo: ["photography", "photographer"], photography: ["photo", "photographer"],
};
function normaliseSearch(value) {
  return String(value ?? "").normalize("NFKC").toLocaleLowerCase("en-IN")
    .replace(/[’']/g, "").replace(/[^\p{L}\p{N}₹]+/gu, " ").trim().replace(/\s+/g, " ");
}
function expandSearchTerms(query) {
  const normalised = normaliseSearch(query);
  const terms = new Set(normalised.split(" ").filter(Boolean));
  for (const term of [...terms]) {
    for (const synonym of SEARCH_SYNONYMS[term] || []) terms.add(normaliseSearch(synonym));
    if (term.endsWith("s") && term.length > 3) terms.add(term.slice(0, -1));
    if (term.length > 4 && term.endsWith("ing")) terms.add(term.slice(0, -3));
  }
  return [...terms];
}
function categoryMatches(sellerCategory, selectedCategory) {
  if (!selectedCategory || selectedCategory === "All") return true;
  const actual = normaliseSearch(sellerCategory);
  const wanted = normaliseSearch(selectedCategory);
  const aliases = (categoryAliases[selectedCategory] || []).map(normaliseSearch);
  return actual === wanted || aliases.includes(actual) || actual.includes(wanted) || aliases.some((alias) => wanted.includes(alias));
}
function sellerSearchScore(seller, query, requestedArea) {
  if (!query) return 0;
  const normalisedQuery = normaliseSearch(query);
  const terms = expandSearchTerms(query);
  const name = normaliseSearch(seller.name);
  const category = normaliseSearch(seller.category);
  const description = normaliseSearch(seller.description);
  const location = normaliseSearch([seller.location, seller.city].join(" "));
  const products = (seller.products || []).map((product) => ({
    name: normaliseSearch(product.name),
    description: normaliseSearch(product.description),
  }));
  let score = 0;
  if (name === normalisedQuery) score += 120;
  else if (name.includes(normalisedQuery)) score += 75;
  if (category === normalisedQuery) score += 95;
  else if (category.includes(normalisedQuery)) score += 55;
  if (location.includes(normalisedQuery)) score += 50;
  if (description.includes(normalisedQuery)) score += 28;
  for (const product of products) {
    if (product.name === normalisedQuery) score = Math.max(score, 115);
    else if (product.name.includes(normalisedQuery)) score += 48;
    if (product.description.includes(normalisedQuery)) score += 12;
  }
  for (const term of terms) {
    if (term.length < 2) continue;
    if (name.split(" ").some((word) => word.startsWith(term))) score += 12;
    if (category.split(" ").some((word) => word.startsWith(term))) score += 14;
    if (location.split(" ").some((word) => word.startsWith(term))) score += requestedArea ? 20 : 5;
    if (description.includes(term)) score += 3;
    if (products.some((product) => product.name.includes(term))) score += 10;
    if (products.some((product) => product.description.includes(term))) score += 2;
  }
  if (requestedArea && location.includes(normaliseSearch(requestedArea))) score += 35;
  if (seller.verified) score += 2;
  if (seller.profile_image_url || seller.cover_image_url) score += 1;
  return score;
}
function extractBudget(query) {
  const match = String(query || "").match(/(?:under|below|less than|within|budget of|upto|up to|₹|rs\.?\s*)\s*₹?\s*(\d[\d,]*)/i);
  if (!match) return null;
  const amount = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}
function queryWithoutBudget(query) {
  return String(query || "").replace(/(?:under|below|less than|within|budget of|upto|up to)\s*₹?\s*\d[\d,]*|₹\s*\d[\d,]*|rs\.?\s*\d[\d,]*/ig, " ").trim();
}
export async function getPublicSellers({ query = "", category = "All", near = "", sort = "relevant", searchType = "seller" } = {}) {
  let rows;
  if (!supabase) {
    const state = demoState();
    rows = state.sellers.filter((seller) => seller.verification_status === "approved").map((seller) => ({
      ...seller,
      products: state.products.filter((product) => product.seller_id === seller.id),
    }));
  } else {
    // Fetch approved sellers in pages so discovery does not silently stop at 200.
    // Keep a bounded page size to avoid one oversized PostgREST response.
    const data = [];
    const pageSize = 500;
    for (let from = 0; ; from += pageSize) {
      const { data: page, error } = await supabase.from("sellers").select(sellerSelect)
        .eq("verification_status", "approved")
        .order("created_at", { ascending: false })
        .range(from, from + pageSize - 1);
      if (error) throw error;
      data.push(...(page ?? []));
      if (!page || page.length < pageSize) break;
    }
    rows = data.map(sellerOf);
  }
  const sellerIds = rows.map((seller) => seller.id);
  const productIds = rows.flatMap((seller) => (seller.products || []).map((product) => product.id));
  const likeData = await getContentLikeData(sellerIds, productIds);
  rows = rows.map((seller) => ({ ...seller, like_count: Number(likeData.sellerCounts[seller.id] || 0), liked_by_me: likeData.likedSellers.includes(seller.id), products: (seller.products || []).map((product) => ({ ...product, like_count: Number(likeData.productCounts[product.id] || 0), liked_by_me: likeData.likedProducts.includes(product.id) })) }));
  const requestedArea = near || "";
  const budget = extractBudget(query);
  const effectiveQuery = normaliseSearch(queryWithoutBudget(query));
  const ranked = rows.filter((seller) => {
    if (seller.verification_status !== "approved") return false;
    if (!categoryMatches(seller.category, category)) return false;
    if (requestedArea && !normaliseSearch([seller.location, seller.city].join(" ")).includes(normaliseSearch(requestedArea))) return false;
    if (budget !== null && !(seller.products || []).some((product) => Number(product.price) > 0 && Number(product.price) <= budget)) return false;
    if (!effectiveQuery) return true;
    const sellerFields = [seller.name, seller.category, seller.location, seller.city, seller.description];
    const productFields = (seller.products || []).flatMap((product) => [product.name, product.description]);
    const searchable = normaliseSearch((searchType === "product" ? productFields : sellerFields).join(" "));
    const terms = expandSearchTerms(effectiveQuery);
    return searchable.includes(effectiveQuery) || terms.some((term) => term.length > 1 && searchable.includes(term));
  }).map((seller) => ({ seller, score: sellerSearchScore(seller, effectiveQuery, requestedArea) }));
  ranked.sort((a, b) => {
    if (sort === "name") return String(a.seller.name || "").localeCompare(String(b.seller.name || ""));
    if (sort === "recent") return String(b.seller.created_at || "").localeCompare(String(a.seller.created_at || ""));
    return Number(b.seller.like_count || 0) - Number(a.seller.like_count || 0) || b.score - a.score || String(a.seller.name || "").localeCompare(String(b.seller.name || ""));
  });
  return ranked.map(({ seller }) => seller);
}

export async function getPublicSellerCards({ limit = 24, featuredOnly = false, sellerIds = null } = {}) {
  const maxRows = Math.max(1, Math.min(60, Number(limit) || 24));
  if (Array.isArray(sellerIds) && sellerIds.length === 0) return [];

  let rows;
  if (!supabase) {
    const state = demoState();
    rows = state.sellers
      .filter((seller) => seller.verification_status === "approved")
      .filter((seller) => !featuredOnly || seller.featured)
      .filter((seller) => !Array.isArray(sellerIds) || sellerIds.includes(seller.id))
      .slice(0, maxRows);
  } else {
    let request = supabase.from("sellers")
      .select("id,slug,business_name,location,city,description,profile_image_url,featured,verified,created_at,category:categories(name)")
      .eq("verification_status", "approved")
      .order("created_at", { ascending: false })
      .limit(maxRows);
    if (featuredOnly) request = request.eq("featured", true);
    if (Array.isArray(sellerIds)) request = request.in("id", sellerIds);
    const { data, error } = await request;
    if (error) throw error;
    rows = data ?? [];
  }

  const sellers = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.business_name || row.name || "",
    business_name: row.business_name || row.name || "",
    category: row.category?.name ?? row.category ?? "Local",
    location: row.location ?? row.city ?? "Chennai",
    city: row.city ?? "Chennai",
    description: row.description ?? "",
    profile_image_url: row.profile_image_url ?? "",
    featured: Boolean(row.featured),
    verified: Boolean(row.verified),
    created_at: row.created_at ?? null,
  }));
  const likeData = await getContentLikeData(sellers.map((seller) => seller.id), []);
  return sellers.map((seller) => ({
    ...seller,
    like_count: Number(likeData.sellerCounts[seller.id] || 0),
    liked_by_me: likeData.likedSellers.includes(seller.id),
  }));
}

export async function getPublicSeller(slug) {
  if (!supabase) {
    const state = demoState();
    const row = state.sellers.find((s) => s.slug === slug || s.id === slug && s.verification_status === "approved");
    if (!row || row.verification_status !== "approved") return null;
    return { ...row, products: state.products.filter((p) => p.seller_id === row.id) };
  }
  const { data, error } = await supabase.from("sellers").select(sellerSelect).eq("slug",slug).eq("verification_status","approved").maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const seller = sellerOf(data);
  const likeData = await getContentLikeData([seller.id], seller.products.map((product) => product.id));
  return { ...seller, like_count: Number(likeData.sellerCounts[seller.id] || 0), liked_by_me: likeData.likedSellers.includes(seller.id), products: seller.products.map((product) => ({ ...product, like_count: Number(likeData.productCounts[product.id] || 0), liked_by_me: likeData.likedProducts.includes(product.id) })) };
}

export async function getSession() {
  if (!supabase) return currentDemoUser() ? { user: currentDemoUser() } : null;
  const { data } = await supabase.auth.getSession();
  return data.session ?? null;
}

export function subscribeToAuthChanges(callback) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback?.(event, session);
  });
  return () => data?.subscription?.unsubscribe?.();
}

/**
 * Count a public seller catalogue visit without collecting names, phone numbers,
 * IP addresses or full user-agent strings. A browser is counted once per seller
 * every 30 minutes; the random visitor key is first-party and pseudonymous.
 */
export async function recordSellerPageView(sellerId, source = "direct") {
  if (!supabase || !sellerId || typeof window === "undefined") return false;
  const allowedSources = new Set(["direct", "whatsapp", "instagram", "qr", "search"]);
  const cleanSource = allowedSources.has(String(source).toLowerCase())
    ? String(source).toLowerCase()
    : "other";
  const dedupeKey = "nammaspot-view-" + sellerId;
  const now = Date.now();
  try {
    const previous = Number(window.sessionStorage.getItem(dedupeKey) || 0);
    if (previous && now - previous < 30 * 60 * 1000) return false;
  } catch {}

  let visitorKey = "";
  try {
    visitorKey = window.localStorage.getItem("nammaspot-visitor-key") || "";
    if (!visitorKey) {
      visitorKey = window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
            const r = Math.random() * 16 | 0;
            return (c === "x" ? r : (r & 3 | 8)).toString(16);
          });
      window.localStorage.setItem("nammaspot-visitor-key", visitorKey);
    }
  } catch {
    visitorKey = window.crypto?.randomUUID?.() || "";
  }
  if (!visitorKey) return false;

  const { data, error } = await needBackend().rpc("record_seller_page_view", {
    p_seller_id: sellerId,
    p_visitor_key: visitorKey,
    p_source: cleanSource,
  });
  if (error) throw error;
  if (data === true) {
    try { window.sessionStorage.setItem(dedupeKey, String(now)); } catch {}
  }
  return data === true;
}

export async function getSellerPageAnalytics(sellerId, days = 30) {
  if (!supabase) return { total_views: 0, unique_visitors: 0, today_views: 0, daily: [], sources: [] };
  const { data, error } = await needBackend().rpc("get_seller_page_analytics", {
    p_seller_id: sellerId,
    p_days: Math.max(1, Math.min(90, Number(days) || 30)),
  });
  if (error) throw error;
  return data || { total_views: 0, unique_visitors: 0, today_views: 0, daily: [], sources: [] };
}

export function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase().slice(0,320);
}

export function normalizePhone(value) {
  const digits = String(value ?? "").replace(/[^0-9]/g, "");
  if (digits.length === 10) return "+91" + digits;
  if (digits.length === 11 && digits.startsWith("0")) return "+91" + digits.slice(1);
  if (digits.length === 12 && digits.startsWith("91")) return "+" + digits;
  return String(value ?? "").trim();
}

export async function signInSeller(nammaspotId, password) {
  if (!supabase) throw new BackendNotConfiguredError();
  const client = needBackend();
  const cleanId = text(nammaspotId, 40).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (!cleanId) throw new Error("Enter your NammaSpot ID.");
  const email = cleanId.toLowerCase() + "@accounts.nammaspot.internal";
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function startSellerPasswordSetup(nammaspotId, email) {
  if (!supabase) throw new BackendNotConfiguredError();
  const client = needBackend();
  const normalized = normalizeEmail(email);
  const { data, error } = await client.rpc("lookup_seller_email", {
    p_nammaspot_id: text(nammaspotId, 40),
    p_email: normalized,
  });
  if (error) throw error;
  const account = data?.[0];
  if (!account?.can_set_password) throw new Error("We couldn't verify those details. Check your NammaSpot ID and email, then try again.");
  const { error: otpError } = await client.auth.signInWithOtp({
    email: normalized,
    options: { shouldCreateUser: false },
  });
  if (otpError) throw otpError;
  return normalized;
}

export async function verifySellerPasswordSetupOtp(email, token) {
  if (!supabase) throw new BackendNotConfiguredError();
  const { data, error } = await needBackend().auth.verifyOtp({
    email: normalizeEmail(email),
    token: text(token, 10),
    type: "email",
  });
  if (error) throw error;
  return data;
}

export async function setSellerPassword(password) {
  if (!supabase) throw new BackendNotConfiguredError();
  validatePassword(password);
  const { data, error } = await supabase.functions.invoke("set-seller-credentials", {
    body: { password },
  });
  if (error) throw error;
  if (!data?.ok) throw new Error(data?.error || "Could not create your login password.");
  return data;
}

export async function startSellerRegistration(values) {
  if (!supabase) throw new BackendNotConfiguredError();
  const client = needBackend();
  const cleanBusiness = text(values.business, 160);
  if (!cleanBusiness) throw new Error("Enter your business name.");
  validatePassword(values.password, { name: values.owner, businessName: cleanBusiness });

  const { data, error } = await client.functions.invoke("create-seller-account", {
    body: {
      password: values.password,
      business: cleanBusiness,
      owner: text(values.owner,120),
      phone: normalizePhone(values.phone),
      category: text(values.category,80),
      location: text(values.location,240),
      locationUrl: text(values.locationUrl,500),
      description: text(values.description,300),
      whatsapp: normalizePhone(values.whatsapp || values.phone),
      instagram: text(values.instagram,500),
    },
  });

  if (error) {
    let message = error.message;
    if (error.context && typeof error.context.clone === "function") {
      try {
        const response = await error.context.clone();
        const body = await response.json();
        message = body?.error || body?.message || message;
      } catch {}
    }
    throw new Error(message || "Seller account creation failed.");
  }
  if (!data?.ok) throw new Error(data?.error || "Seller account creation failed.");

  // The account is created with email confirmation already completed on the server.
  // Sign in immediately so the existing RLS-protected trigger/profile flow can be used.
  const assignedId = String(data.nammaspotId || "").toUpperCase();
  if (!/^NS-[0-9]{6,}$/.test(assignedId)) throw new Error("Your account was created, but its NammaSpot ID could not be confirmed. Please contact support before trying to register again.");
  await signInSeller(assignedId, values.password);
  return { nammaspotId: assignedId };
}

export async function verifySellerRegistrationOtp() {
  throw new Error("Email verification is not used for NammaSpot seller signup.");
}

export async function signOut() {
  if (!supabase) { setCurrentDemoUser(null); return; }
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function signUpSeller(values) {
  if (!supabase) throw new BackendNotConfiguredError();
  return startSellerRegistration(values);
}

export async function getCurrentProfile() {
  if (!supabase) {
    const user = currentDemoUser();
    return user ? { id:user.id,name:user.name,email:user.email,phone:user.phone,role:user.role } : null;
  }
  const client = needBackend();
  const session = await getSession();
  if (!session?.user) return null;
  const { data,error } = await client.from("users").select("id,name,email,phone,role").eq("id",session.user.id).maybeSingle();
  if (error) throw error;
  return data ?? null;
}

export async function getMySeller() {
  if (!supabase) {
    const user = currentDemoUser();
    if (!user) throw new Error("Please sign in.");
    const row = demoState().sellers.find((s) => s.user_id === user.id);
    return row ? { ...row, products: demoState().products.filter((p) => p.seller_id === row.id) } : null;
  }
  const client = needBackend();
  const session = await getSession();
  if (!session?.user) throw new Error("Please sign in.");
  const { data,error } = await client.from("sellers").select(sellerSelect).eq("user_id",session.user.id).maybeSingle();
  if (error) throw error;
  return data ? sellerOf(data) : null;
}

export async function updateSellerImages(sellerId, values) {
  if (!supabase) throw new BackendNotConfiguredError();
  const client = needBackend();
  const session = await getSession();
  if (!session?.user) throw new Error("Please sign in.");
  const { data: current, error: readError } = await client.from("sellers")
    .select("profile_image_url,cover_image_url")
    .eq("id", sellerId)
    .eq("user_id", session.user.id)
    .single();
  if (readError) throw readError;
  const payload = {
    ...(values.profile_image_url !== undefined ? { profile_image_url: values.profile_image_url || null } : {}),
    ...(values.cover_image_url !== undefined ? { cover_image_url: values.cover_image_url || null } : {}),
  };
  const { data, error } = await client.from("sellers").update(payload).eq("id", sellerId).eq("user_id", session.user.id).select("profile_image_url,cover_image_url").single();
  if (error) throw error;
  const cleanupUrls = new Set([current?.profile_image_url, current?.cover_image_url].filter((url) => url && !Object.values(payload).includes(url)));
  const cleanupResults = await Promise.allSettled([...cleanupUrls].map((url) => removeMediaIfUnreferenced(url)));
  if (cleanupResults.some((result) => result.status === "rejected")) {
    throw new Error("Profile image updated, but an old image could not be fully removed from storage. Please retry or contact NammaSpot support.");
  }
  return data;
}

export async function updateMySeller(sellerId, values) {
  if (!supabase) {
    const state = demoState(); const index = state.sellers.findIndex((s) => s.id === sellerId);
    if (index < 0) throw new Error("Seller profile not found.");
    state.sellers[index] = { ...state.sellers[index], business_name:text(values.business_name,160), name:text(values.business_name,160), owner_name:text(values.owner_name,120), category:text(values.category_id,80) || state.sellers[index].category, category_id:text(values.category_id,80), location:text(values.location,240), location_url:text(values.location_url,500), city:text(values.city,80) || "Chennai", description:text(values.description,600), phone:text(values.contact,40), contact:text(values.contact,40), whatsapp_phone:text(values.whatsapp_phone,40), instagram_url:text(values.instagram_url,500), opening_time:values.opening_time || "", closing_time:values.closing_time || "" };
    saveDemo(state); return { ...state.sellers[index], products:state.products.filter((p) => p.seller_id === sellerId) };
  }
  const client = needBackend();
  const { data,error } = await client.from("sellers").update({ business_name:text(values.business_name,160), owner_name:text(values.owner_name,120), category_id:values.category_id || null, location:text(values.location,240), location_url:text(values.location_url,500), city:text(values.city,80), description:text(values.description,600), contact:text(values.contact,40), whatsapp_phone:text(values.whatsapp_phone,40), instagram_url:text(values.instagram_url,500), opening_time:values.opening_time || null, closing_time:values.closing_time || null }).eq("id",sellerId).select("*,category:categories(id,name)").single();
  if (error) throw error;
  return data;
}

export async function listMyProducts(sellerId) {
  if (!supabase) return productsOf(demoState().products.filter((p) => p.seller_id === sellerId));
  const client = needBackend();
  const { data,error } = await client.from("products").select("id,seller_id,product_name,description,price,availability,image_url,category_id,featured,subcategory_id,created_at").eq("seller_id",sellerId).order("created_at",{ascending:false});
  if (error) throw error; return productsOf(data ?? []);
}

export async function createProduct(values) {
  if (!supabase) {
    const state=demoState(); const product={id:uid("product"),seller_id:values.seller_id,product_name:text(values.product_name,160),name:text(values.product_name,160),description:text(values.description,1000),price:Number(values.price),availability:Boolean(values.availability),available:Boolean(values.availability),image_url:text(values.image_url,800),category_id:values.category_id || null,subcategory_id:values.subcategory_id || null,created_at:new Date().toISOString()};
    state.products.unshift(product); saveDemo(state); return productsOf([product])[0];
  }
  const client = needBackend();
  const productName = text(values.product_name,160);
  if (!productName) throw new Error("Enter a product name.");
  const imageUrl = text(values.image_url,800) || null;
  const { data,error } = await client.from("products").insert({
    seller_id:values.seller_id,
    name:productName,
    product_name:productName,
    description:text(values.description,1000),
    price:Number(values.price),
    available:Boolean(values.availability),
    availability:Boolean(values.availability),
    image_url:imageUrl,
    category_id:values.category_id || null,
    subcategory_id:values.subcategory_id || null
  }).select("id,seller_id,name,product_name,description,price,available,availability,image_url,category_id,featured,subcategory_id,created_at").single();
  if (error) { if (imageUrl) { try { await removeMediaIfUnreferenced(imageUrl); } catch {} } throw error; }
  return productsOf([data])[0];
}

export async function updateProduct(productId,values) {
  if (!supabase) {
    const state=demoState(); const index=state.products.findIndex((p)=>p.id===productId);
    if(index<0) throw new Error("Product not found.");
    state.products[index]={...state.products[index],product_name:text(values.product_name,160),name:text(values.product_name,160),description:text(values.description,1000),price:Number(values.price),availability:Boolean(values.availability),available:Boolean(values.availability),image_url:text(values.image_url,800),category_id:values.category_id || null,subcategory_id:values.subcategory_id || null};
    saveDemo(state); return productsOf([state.products[index]])[0];
  }
  const client=needBackend();
  const productName = text(values.product_name,160);
  if (!productName) throw new Error("Enter a product name.");
  const {data:before,error:beforeError}=await client.from("products").select("id,image_url").eq("id",productId).single();
  if(beforeError) throw beforeError;
  const nextImage=text(values.image_url,800)||null;
  const {data,error}=await client.from("products").update({
    name:productName,
    product_name:productName,
    description:text(values.description,1000),
    price:Number(values.price),
    available:Boolean(values.availability),
    availability:Boolean(values.availability),
    image_url:nextImage,
    category_id:values.category_id||null,
    subcategory_id:values.subcategory_id||null
  }).eq("id",productId).select("id,seller_id,name,product_name,description,price,available,availability,image_url,category_id,featured,subcategory_id,created_at").single();
  if(error) {
    if (nextImage && nextImage !== before?.image_url) { try { await removeMediaIfUnreferenced(nextImage); } catch {} }
    throw error;
  }
  if(before?.image_url&&before.image_url!==nextImage){
    try { await removeMediaIfUnreferenced(before.image_url); }
    catch (cleanupError) { throw new Error("Product updated, but the old image could not be fully deleted from storage. Please contact NammaSpot support."); }
  }
  return productsOf([data])[0];
}

export async function getSellerGrowthFeatureAccess(sellerId) {
  if (!supabase) return {};
  const client = needBackend();
  const { data, error } = await client.from("seller_feature_access")
    .select("feature_key,status,enabled")
    .eq("seller_id", sellerId);
  if (error) throw error;
  return Object.fromEntries((data || []).map(row => [row.feature_key, row]));
}

export async function getSellerGrowthSubcategories(sellerId) {
  if (!supabase) return [];
  const client = needBackend();
  const { data, error } = await client.from("seller_catalogue_subcategories")
    .select("id,name")
    .eq("seller_id", sellerId)
    .eq("status", "approved")
    .order("sort_order");
  if (error) throw error;
  return data || [];
}

export async function setProductFeatured(productId, featured) {
  const client = needBackend();
  const { error } = await client.rpc("seller_set_product_featured", {
    p_product_id: productId,
    p_featured: Boolean(featured),
  });
  if (error) throw error;
  return Boolean(featured);
}

function sellerMediaPathFromUrl(url, userId) {
  if (!url || !userId) return null;
  const marker = "/storage/v1/object/public/seller-media/";
  const index = String(url).indexOf(marker);
  if (index < 0) return null;
  const path = decodeURIComponent(String(url).slice(index + marker.length));
  return path.startsWith(userId + "/") ? path : null;
}

async function removeMediaIfUnreferenced(url) {
  if (!url || !supabase) return;
  const client = needBackend();
  const [sellers, products, gallery] = await Promise.all([
    client.from("sellers").select("profile_image_url,cover_image_url"),
    client.from("products").select("image_url"),
    client.from("product_images").select("image_url"),
  ]);
  if (sellers.error || products.error || gallery.error) throw new Error("Could not verify whether this image is still in use.");
  const references = [
    ...(sellers.data || []).flatMap((row) => [row.profile_image_url, row.cover_image_url]),
    ...(products.data || []).map((row) => row.image_url),
    ...(gallery.data || []).map((row) => row.image_url),
  ].filter(Boolean);
  if (references.includes(url)) return;
  const marker = "/storage/v1/object/public/seller-media/";
  if (String(url).includes(marker)) {
    const session = await getSession();
    const path = sellerMediaPathFromUrl(url, session?.user?.id);
    if (!path) throw new Error("Could not verify ownership of this uploaded image, so it was not marked as fully deleted.");
    const { error } = await supabase.storage.from("seller-media").remove([path]);
    if (error) throw error;
  }
}

async function removeOwnedSellerMedia(url) {
  const session = await getSession();
  const path = sellerMediaPathFromUrl(url, session?.user?.id);
  if (!path) return;
  const { error } = await supabase.storage.from("seller-media").remove([path]);
  if (error) throw error;
}

export async function deleteProduct(productId) {
  if (!supabase) { const state=demoState(); state.products=state.products.filter((p)=>p.id!==productId); saveDemo(state); return; }
  const client=needBackend();
  const { data: product, error: fetchError } = await client.from("products").select("id,image_url").eq("id",productId).single();
  if (fetchError) throw fetchError;
  const { data: gallery, error: galleryError } = await client.from("product_images").select("image_url").eq("product_id",productId);
  if (galleryError) throw galleryError;
  const imageUrls = [...new Set([product?.image_url, ...(gallery||[]).map(item=>item.image_url)].filter(Boolean))];
  const {error}=await client.from("products").delete().eq("id",productId);
  if(error) throw error;
  const cleanupResults = await Promise.allSettled(imageUrls.map((url) => removeMediaIfUnreferenced(url)));
  if (cleanupResults.some((result) => result.status === "rejected")) {
    throw new Error("Product was deleted, but one or more image files could not be removed from storage. Please retry cleanup or contact NammaSpot support.");
  }
}

export async function createEnquiry(values) {
  const customerName = text(values.customer_name, 120);
  const customerContact = text(values.customer_contact, 160);
  const message = text(values.message, 2000);
  const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerContact);
  const phoneDigits = customerContact.replace(/\D/g, "");
  const phoneIsValid = /^[0-9+() -]+$/.test(customerContact) && phoneDigits.length >= 10 && phoneDigits.length <= 15;
  if (customerName.length < 2) throw new Error("Enter your name (at least 2 characters).");
  if (!emailIsValid && !phoneIsValid) throw new Error("Enter a valid phone number or email address.");
  if (message.length < 3) throw new Error("Please add a little more detail to your message.");
  if (!supabase) {
    const state=demoState();
    state.enquiries.unshift({id:uid("enquiry"),user_id:currentDemoUser()?.id||null,seller_id:values.seller_id,product_id:values.product_id||null,customer_name:customerName,customer_contact:customerContact,message,status:"pending",enquiry_date:new Date().toISOString(),product:{product_name:demoState().products.find((p)=>p.id===values.product_id)?.name||""}});
    saveDemo(state); return {id:state.enquiries[0].id,status:"pending"};
  }
  const client=needBackend();
  const {data,error}=await client.rpc("create_public_enquiry",{
    p_seller_id:values.seller_id,
    p_product_id:values.product_id||null,
    p_customer_name:customerName,
    p_customer_contact:customerContact,
    p_message:message
  });
  if(error) throw error;
  const row=Array.isArray(data)?data[0]:data;
  if(!row?.id) throw new Error("Your enquiry could not be confirmed. Please try again.");
  return row;
}

export async function getMySellerNotifications(sellerId, limit = 30) {
  if (!sellerId || !supabase) return [];
  const { data, error } = await needBackend().from("seller_notifications")
    .select("id,notification_type,title,message,related_id,read_at,created_at")
    .eq("seller_id", sellerId).order("created_at", { ascending: false })
    .limit(Math.max(1, Math.min(50, Number(limit) || 30)));
  if (error) throw error;
  return data || [];
}
export async function markSellerNotificationRead(notificationId) {
  if (!supabase || !notificationId) return;
  const { error } = await needBackend().from("seller_notifications")
    .update({ read_at: new Date().toISOString() }).eq("id", notificationId);
  if (error) throw error;
}
export async function markAllSellerNotificationsRead(sellerId) {
  if (!supabase || !sellerId) return;
  const { error } = await needBackend().from("seller_notifications")
    .update({ read_at: new Date().toISOString() }).eq("seller_id", sellerId).is("read_at", null);
  if (error) throw error;
}
export async function getMyEnquiries(sellerId) {
  if (!supabase) return demoState().enquiries.filter((e)=>e.seller_id===sellerId);
  const client=needBackend(); const {data,error}=await client.from("enquiries").select("id,customer_name,customer_contact,message,status,enquiry_date,product:products(product_name)").eq("seller_id",sellerId).order("enquiry_date",{ascending:false}); if(error) throw error; return data||[];
}

export async function updateEnquiryStatus(id,status) {
  const allowed = {new:"pending",pending:"pending",read:"viewed",viewed:"viewed",replied:"responded",responded:"responded",closed:"closed"};
  const dbStatus = allowed[status];
  if (!dbStatus) throw new Error("Choose a valid enquiry status.");
  if (!supabase) { const state=demoState(); const item=state.enquiries.find((e)=>e.id===id); if(item)item.status=status==="new"?"pending":status; saveDemo(state); return; }
  const client=needBackend();
  const {data,error}=await client.from("enquiries").update({status:dbStatus}).eq("id",id).select("id,status").maybeSingle();
  if(error) throw error;
  if(!data) throw new Error("This enquiry could not be updated. Please refresh and try again.");
}

export async function createReview(values) {
  if (!supabase) throw new BackendNotConfiguredError();
  const reviewerName = text(values.reviewer_name, 80);
  const rawContact = String(values.reviewer_contact || "").trim();
  let reviewerContact = "";
  if (rawContact.includes("@")) {
    reviewerContact = normalizeEmail(rawContact);
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(reviewerContact)) throw new Error("Enter a valid email address.");
  } else {
    const digits = rawContact.replace(/\\D/g, "");
    if (digits.length < 10 || digits.length > 15) throw new Error("Enter a valid phone number or email.");
    reviewerContact = normalizePhone(rawContact);
  }
  const rating = Number(values.rating);
  const comment = text(values.comment, 1000);
  if (reviewerName.length < 2) throw new Error("Enter your name (at least 2 characters).");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error("Choose a rating from 1 to 5 stars.");
  if (comment.length < 5) throw new Error("Please write at least 5 characters about your experience.");
  const { error } = await needBackend().from("reviews").insert({
    seller_id: values.seller_id,
    reviewer_name: reviewerName,
    reviewer_contact: reviewerContact,
    rating,
    comment,
    status: "pending"
  });
  if (error?.code === "23505") throw new Error("A review has already been submitted for this seller using those contact details.");
  if (error) throw error;
  return { status: "pending" };
}

export async function getPublicReviews(sellerId) {
  if (!supabase) throw new BackendNotConfiguredError();
  const { data, error } = await needBackend().from("public_reviews")
    .select("id,seller_id,reviewer_name,rating,comment,created_at")
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  return data ?? [];
}

export async function adminListReviews() {
  if (!supabase) throw new BackendNotConfiguredError();
  const { data, error } = await needBackend().from("reviews")
    .select("id,seller_id,reviewer_name,rating,comment,status,created_at,seller:sellers(business_name,slug)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return data ?? [];
}

export async function adminUpdateReviewStatus(id, status) {
  if (!["approved", "rejected"].includes(status)) throw new Error("Choose approve or reject.");
  const { data, error } = await needBackend().from("reviews")
    .update({ status })
    .eq("id", id)
    .select("id,status")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Review could not be updated. Refresh the page and try again.");
  return data;
}

export async function listMyFavourites() {
  if (!supabase) { const user=currentDemoUser(); return user ? demoState().favourites.filter((x)=>x.user_id===user.id).map((x)=>x.seller_id) : []; }
  const client=needBackend(); const session=await getSession(); if(!session?.user)return []; const {data,error}=await client.from("favourites").select("seller_id").eq("user_id",session.user.id); if(error)throw error; return (data||[]).map((x)=>x.seller_id);
}

export async function saveFavourite(sellerId) {
  if (!supabase) { const state=demoState(); const user=currentDemoUser(); if(!user) return; if(!state.favourites.some((x)=>x.user_id===user.id&&x.seller_id===sellerId))state.favourites.push({user_id:user.id,seller_id:sellerId}); saveDemo(state); return; }
  const client=needBackend(); const session=await getSession(); if(!session?.user)throw new Error("Please sign in to sync saved sellers."); const {error}=await client.from("favourites").insert({user_id:session.user.id,seller_id:sellerId}); if(error&&error.code!=="23505")throw error;
}

export async function removeFavourite(sellerId) {
  if (!supabase) { const state=demoState(); const user=currentDemoUser(); state.favourites=state.favourites.filter((x)=>x.user_id!==user?.id||x.seller_id!==sellerId); saveDemo(state); return; }
  const client=needBackend(); const session=await getSession(); if(!session?.user)return; const {error}=await client.from("favourites").delete().eq("user_id",session.user.id).eq("seller_id",sellerId); if(error)throw error;
}

export async function isCurrentUserAdmin() {
  if (!supabase) return currentDemoUser()?.role === "admin";
  const client=needBackend(); const session=await getSession(); if(!session?.user)return false; const {data,error}=await client.from("admins").select("user_id").eq("user_id",session.user.id).maybeSingle(); if(error)throw error; return Boolean(data);
}

export async function changeCurrentUserPassword(newPassword) {
  if (!supabase) throw new BackendNotConfiguredError();
  validatePassword(newPassword);
  const client = needBackend();
  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function adminOtpUsageAlerts() {
  if (!supabase) return [];
  const client = needBackend();
  const { data, error } = await client.rpc("admin_otp_usage_alerts");
  if (error) throw error;
  return data ?? [];
}

export async function adminStorageUsage() {
  if (!supabase) return null;
  const client = needBackend();
  const { data, error } = await client.rpc("admin_storage_usage");
  if (error) throw error;
  return Array.isArray(data) ? data[0] ?? null : data;
}

export async function adminStoragePlans() {
  const {data,error}=await needBackend().from("seller_storage_plans").select("code,name,quota_bytes,max_file_bytes,updated_at,updated_by").order("quota_bytes");
  if(error)throw error; return data||[];
}
export async function adminStorageFiles(sellerId) {
  const {data,error}=await needBackend().rpc("admin_storage_files",{p_seller_id:sellerId});
  if(error)throw error; return data||[];
}
export async function adminCleanupOrphanedMedia() {
  const { data, error } = await needBackend().functions.invoke("admin-cleanup-orphaned-media", { body: {} });
  if (error) {
    if (error.context && typeof error.context.clone === "function") {
      try {
        const body = await error.context.clone().json();
        throw new Error(body?.error || body?.message || error.message);
      } catch (responseError) {
        if (responseError instanceof Error && responseError.message) throw responseError;
      }
    }
    throw error;
  }
  if (!data?.success) throw new Error(data?.error || "Storage cleanup did not finish. Please retry.");
  return data;
}

export async function adminStorageEvents() {
  const {data,error}=await needBackend().rpc("admin_storage_events");
  if(error)throw error; return data||[];
}
export async function recordSellerStorageEvent(eventType,requestedBytes,message) {
  if(!supabase)return;
  const {error}=await needBackend().rpc("record_seller_storage_event",{p_event_type:eventType,p_requested_bytes:requestedBytes??null,p_message:message||""});
  if(error)throw error;
}
export async function adminStorageSellers() {
  const {data,error}=await needBackend().rpc("admin_storage_sellers");
  if(error)throw error; return data||[];
}
export async function adminStorageAudit() {
  const {data,error}=await needBackend().rpc("admin_storage_audit");
  if(error)throw error; return data||[];
}
export async function adminStoragePlanAudit() {
  const {data,error}=await needBackend().rpc("admin_storage_plan_audit");
  if(error)throw error; return data||[];
}
export async function adminPlatformStorageSettings() {
  const {data,error}=await needBackend().from("storage_platform_settings").select("configured_storage_allowance_bytes,warning_percent,critical_percent,emergency_percent,updated_at,updated_by").eq("id",true).single();
  if(error)throw error; return data;
}
export async function adminAssignSellerStorage(values) {
  const {error}=await needBackend().rpc("admin_update_seller_storage",{
    p_seller_id:values.sellerId,p_plan_code:values.planCode,p_custom_quota_bytes:values.customQuotaBytes??null,
    p_custom_max_file_bytes:values.customMaxFileBytes??null,p_reason:values.reason||""
  });
  if(error)throw error;
}
export async function adminUpdateStoragePlan(values) {
  const {error}=await needBackend().rpc("admin_update_storage_plan",{p_plan_code:values.planCode,p_quota_bytes:values.quotaBytes,p_max_file_bytes:values.maxFileBytes});
  if(error)throw error;
}
export async function adminUpdatePlatformStorageSettings(values) {
  const {error}=await needBackend().rpc("admin_update_platform_storage_settings",{
    p_allowance_bytes:values.allowanceBytes,p_warning:values.warningPercent,p_critical:values.criticalPercent,p_emergency:values.emergencyPercent
  });
  if(error)throw error;
}

export async function adminPlatformActivity() {
  if (!supabase) return { total_likes: 0, total_enquiries: 0, new_enquiries: 0, views_30d: 0 };
  const { data, error } = await needBackend().rpc("admin_platform_activity");
  if (error) throw error;
  return data || { total_likes: 0, total_enquiries: 0, new_enquiries: 0, views_30d: 0 };
}

export async function adminListSellers() {
  if (!supabase) return demoState().sellers.map((s)=>({id:s.id,slug:s.slug,business_name:s.business_name,owner_name:s.owner_name,contact:s.contact||s.phone,whatsapp_phone:s.whatsapp_phone||s.whatsapp||s.contact||s.phone,verification_status:s.verification_status,verified:s.verified,featured:Boolean(s.featured),created_at:s.created_at||"",location:s.location,category:{name:s.category}}));
  const client=needBackend(); const {data,error}=await client.from("sellers").select("id,slug,business_name,owner_name,contact,whatsapp_phone,verification_status,verified,featured,created_at,location,category:categories(name)").order("created_at",{ascending:false}).limit(100); if(error)throw error; return data||[];
}

export async function adminDeleteSuspendedSeller(sellerId) {
  if (!supabase) {
    const state = demoState();
    const seller = state.sellers.find((item) => item.id === sellerId);
    if (!seller) throw new Error("Seller not found.");
    if (seller.verification_status !== "suspended") throw new Error("Only suspended seller accounts can be permanently deleted.");
    const userId = seller.user_id;
    state.favourites = state.favourites.filter((item) => item.seller_id !== sellerId);
    state.enquiries = state.enquiries.filter((item) => item.seller_id !== sellerId);
    state.products = state.products.filter((item) => item.seller_id !== sellerId);
    state.sellers = state.sellers.filter((item) => item.id !== sellerId);
    if (userId) state.users = state.users.filter((item) => item.id !== userId);
    if (currentDemoUser()?.id === userId) setCurrentDemoUser(null);
    saveDemo(state);
    return { success: true, seller_id: sellerId };
  }
  const client = needBackend();
  const { data, error } = await client.functions.invoke("admin-delete-suspended-seller", {
    body: { seller_id: sellerId },
  });
  if (error) {
    if (error.context && typeof error.context.json === "function") {
      try {
        const body = await error.context.clone().json();
        throw new Error(body?.error || body?.message || error.message);
      } catch (responseError) {
        if (responseError instanceof Error && responseError.message) throw responseError;
      }
    }
    throw error;
  }
  if (!data?.success) throw new Error(data?.error || "Permanent deletion failed.");
  return data;
}

export async function adminUpdateSellerStatus(id,status) {
  if (!supabase) { const state=demoState(); const item=state.sellers.find((s)=>s.id===id); if(item){item.verification_status=status;item.verified=status==="approved";} saveDemo(state); return; }
  const client=needBackend(); const {error}=await client.from("sellers").update({verification_status:status,verified:status==="approved"}).eq("id",id); if(error)throw error;
}

export async function adminSetSellerFeatured(id,featured) {
  if (!supabase) {
    const state=demoState();
    const item=state.sellers.find((seller)=>seller.id===id);
    if(!item) throw new Error("Seller not found.");
    if(item.verification_status!=="approved") throw new Error("Only approved sellers can be featured.");
    item.featured=Boolean(featured);
    saveDemo(state);
    return Boolean(featured);
  }
  const client=needBackend();
  const {error}=await client.from("sellers").update({featured:Boolean(featured)}).eq("id",id).eq("verification_status","approved");
  if(error)throw error;
  return Boolean(featured);
}

export async function adminListCategories() {
  if (!supabase) return demoState().categories.map((name)=>({id:name,name}));
  const client=needBackend(); const {data,error}=await client.from("categories").select("id,name").order("name"); if(error)throw error; return data||[];
}

export async function adminAddCategory(name) {
  if (!supabase) { const state=demoState(); const value=text(name,80); if(value&&!state.categories.includes(value))state.categories.push(value); saveDemo(state); return; }
  const client=needBackend(); const {error}=await client.from("categories").insert({name:text(name,80)}); if(error)throw error;
}

export async function adminRenameCategory(id,name) {
  if (!supabase) { const state=demoState(); const index=state.categories.findIndex((x)=>x===id); if(index>=0)state.categories[index]=text(name,80); saveDemo(state); return; }
  const client=needBackend(); const {error}=await client.from("categories").update({name:text(name,80)}).eq("id",id); if(error)throw error;
}

export async function adminDeleteCategory(id) {
  if (!supabase) { const state=demoState(); state.categories=state.categories.filter((x)=>x!==id); saveDemo(state); return; }
  const client=needBackend(); const {error}=await client.from("categories").delete().eq("id",id); if(error)throw error;
}export async function signInAdmin(email,password) {
  if (!supabase) {
    if (import.meta.env.PROD) throw new BackendNotConfiguredError();
    if (text(email,320).toLowerCase() === "admin@nammaspot.local" && password === "nammaspot-demo") {
      const user = { id:"demo-admin", name:"NammaSpot Admin", email:text(email,320).toLowerCase(), phone:"", role:"admin" };
      setCurrentDemoUser(user);
      return { session:{user}, demo:true };
    }
    throw new Error("Invalid admin login.");
  }
  const client=needBackend();
  const {data,error}=await client.auth.signInWithPassword({email:text(email,320).toLowerCase(),password});
  if(error) throw error;
  const {data:admin,error:adminError}=await client.from("admins").select("user_id").eq("user_id",data.user.id).maybeSingle();
  if(adminError) throw adminError;
  if(!admin) {
    await client.auth.signOut();
    throw new Error("This account is not a NammaSpot admin.");
  }
  return data;
}

export async function signIn(email,password) {
  if (!supabase) {
    if (import.meta.env.PROD) throw new BackendNotConfiguredError();
    if (text(email,320).toLowerCase() === "admin@nammaspot.local" && password === "nammaspot-demo") {
      const user = { id:"demo-admin", name:"NammaSpot Admin", email:text(email,320).toLowerCase(), phone:"", role:"admin" };
      setCurrentDemoUser(user);
      return { session:{user}, demo:true };
    }
    throw new Error("Seller login uses your NammaSpot ID and password.");
  }
  return signInAdmin(email,password);
}
