// ============================================================================
// Fulala domain types — the single source of truth for the data model.
// Ported from docs/CANON.md and the Convex schema. Pure data, no I/O.
// ============================================================================

// --- Order model: four order types, three tenders, one spine ----------------

export const ORDER_TYPES = ["dine_in", "preorder", "delivery", "retail"] as const;
export type OrderType = (typeof ORDER_TYPES)[number];

export const TENDERS = ["stripe", "qerko", "cash"] as const;
export type Tender = (typeof TENDERS)[number];

export const FULFILMENTS = ["eat_in", "takeaway"] as const;
export type Fulfilment = (typeof FULFILMENTS)[number];

/** One order lifecycle, typed. Every type walks the same states, may skip one. */
export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "served",
  "collected",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// --- Roles ------------------------------------------------------------------

export const ROLES = ["owner", "manager", "waiter", "kitchen"] as const;
export type Role = (typeof ROLES)[number];

// --- Menu -------------------------------------------------------------------

export const DIETARY_TAGS = [
  "vegetarian",
  "vegan",
  "contains-seafood",
  "contains-pork",
  "contains-beef",
  "contains-chicken",
  "contains-nuts",
  "gluten-free",
  "dairy-free",
  "halal",
  "kosher",
] as const;
export type DietaryTag = (typeof DIETARY_TAGS)[number];

export interface PriceTier {
  quantity: string; // "4ks", "6ks", "12ks"
  price: number; // CZK whole units
}

export interface OptionGroup {
  key: string; // 'noodleType', 'spiceLevel', 'addOns', ...
  label?: string;
  values: string[];
  required: boolean;
  multi?: boolean; // allow several picks (add-ons)
}

export interface Category {
  id: string;
  name: string;
  displayName: string;
  displayNameLocal?: string; // Czech
  subtitle?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number; // CZK whole units — server-authoritative
  categoryId: string;
  isAvailable: boolean;
  archivedAt?: number; // soft archive epoch ms
  sortOrder: number;
  imageUrl?: string;
  allergens?: string[];
  nameLocal?: string; // Czech
  nameChinese?: string; // 中文
  signatureEmoji?: string; // 🐖 / 🐂 / 🦐 …
  quantity?: string; // "3ks", "6ks"
  isSweet?: boolean;
  isFeatured?: boolean;
  isGlutenFree?: boolean;
  portionGrams?: number;
  servingSize?: string;
  priceTiers?: PriceTier[];
  itemCode?: string; // dim sum numbering "S1"
  optionGroups?: OptionGroup[];
  dietaryTags?: DietaryTag[];
}

// --- Ordering ---------------------------------------------------------------

export interface OrderLineOption {
  groupKey: string;
  value: string;
}

export interface OrderLine {
  id: string;
  menuItemId: string;
  name: string; // denormalized snapshot at order time
  unitPrice: number; // server-computed, never client-supplied
  quantity: number;
  options: OrderLineOption[];
  note?: string;
}

export type PaymentStatus = "pending" | "authorized" | "captured" | "refunded" | "failed";

export interface Payment {
  id: string;
  tender: Tender;
  amount: number;
  status: PaymentStatus;
  createdAt: number;
  externalRef?: string; // stripe pi_*, qerko tx, etc.
}

export interface Order {
  id: string;
  orderType: OrderType;
  fulfilment?: Fulfilment;
  status: OrderStatus;
  channel: "main" | "special"; // daily-number sequence — NOT order type
  tableToken?: string; // dine_in QR token
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  fulfilAt?: number; // epoch ms — preorder/delivery slot
  lines: OrderLine[];
  payments: Payment[];
  subtotal: number; // server-computed
  tax: number; // server-computed
  total: number; // server-computed
  note?: string;
  createdBy: Role;
  createdAt: number;
  dueAt: number; // board sort key
}

// --- Ledger -----------------------------------------------------------------

export type LedgerEventType =
  | "order_created"
  | "status_changed"
  | "payment_added"
  | "payment_refunded"
  | "line_added"
  | "line_removed"
  | "note_added"
  | "cancelled";

export interface LedgerEvent {
  id: string;
  orderId: string;
  type: LedgerEventType;
  status?: OrderStatus;
  tender?: Tender;
  amount?: number;
  note?: string;
  actor: Role;
  at: number; // epoch ms
  prevHash: string; // hash chain
  hash: string; // sha256(prevHash + canonical(event))
}

// --- Staff ------------------------------------------------------------------

export interface StaffMember {
  id: string;
  name: string;
  role: Role;
  pin: string; // hashed
  isActive: boolean;
  createdAt: number;
}

// --- Game layer (game-driven architecture) -----------------------------------

export interface GameProfile {
  id: string; // guest session / staff id
  kind: "guest" | "staff";
  xp: number;
  level: number;
  streak: number; // consecutive-order streak
  ordersPlaced: number;
  achievements: string[]; // achievement ids unlocked
  createdAt: number;
  updatedAt: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji
  xp: number;
  // predicate is evaluated against a profile + the event that triggered check
  metric:
    | "ordersPlaced"
    | "streak"
    | "itemsTried"
    | "spiceLevel"
    | "spendTotal"
    | "categoryExplored";
  threshold: number;
}

export interface GameEvent {
  type: "order_placed" | "item_tried" | "level_up" | "achievement_unlocked" | "streak_extended";
  profileId: string;
  xpDelta?: number;
  orderId?: string;
  meta?: Record<string, string | number>;
  at: number;
}

// --- i18n -------------------------------------------------------------------

export const LOCALES = ["en", "cs", "zh"] as const;
export type Locale = (typeof LOCALES)[number];

export type TranslationKey = string;
