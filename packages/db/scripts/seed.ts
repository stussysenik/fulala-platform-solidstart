// ============================================================================
// Seed the local SQLite store with the real Fulala menu (28 items across the
// dim-sum / noodle / dumpling categories) plus a demo staff + game profile.
// ============================================================================

import { getDb } from "../src/connection.ts";

interface SeedItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  categoryId: string;
  nameLocal?: string;
  nameChinese?: string;
  signatureEmoji?: string;
  quantity?: string;
  isFeatured?: boolean;
  isSweet?: boolean;
  isGlutenFree?: boolean;
  portionGrams?: number;
  servingSize?: string;
  priceTiers?: { quantity: string; price: number }[];
  itemCode?: string;
  dietaryTags?: string[];
  allergens?: string[];
  optionGroups?: unknown[];
}

const now = Date.now();

const categories = [
  { id: "cat_dimsum", name: "dim-sum", displayName: "Dim Sum", displayNameLocal: "Dim Sum", subtitle: "Steamed & fried bites", sortOrder: 1, isActive: 1 },
  { id: "cat_dumplings", name: "dumplings", displayName: "Dumplings", displayNameLocal: "Knedlíčky", subtitle: "Bao, gyoza & potstickers", sortOrder: 2, isActive: 1 },
  { id: "cat_noodles", name: "noodles", displayName: "Noodles", displayNameLocal: "Nudle", subtitle: "Hand-pulled & stir-fried", sortOrder: 3, isActive: 1 },
  { id: "cat_rice", name: "rice", displayName: "Rice Dishes", displayNameLocal: "Rýže", subtitle: "Fried rice & clay pot", sortOrder: 4, isActive: 1 },
  { id: "cat_soups", name: "soups", displayName: "Soups", displayNameLocal: "Polévky", subtitle: "Broths & hot pots", sortOrder: 5, isActive: 1 },
  { id: "cat_drinks", name: "drinks", displayName: "Drinks", displayNameLocal: "Nápoje", subtitle: "Tea, bubble & cold", sortOrder: 6, isActive: 1 },
  { id: "cat_dessert", name: "dessert", displayName: "Dessert", displayNameLocal: "Dezerty", subtitle: "Sweet finishes", sortOrder: 7, isActive: 1 },
];

const items: SeedItem[] = [
  // --- Dim Sum ---
  { id: "m_siu_mai", name: "Siu Mai", description: "Open-topped pork & shrimp steamed dumplings", price: 129, categoryId: "cat_dimsum", nameLocal: "Kyněné knedlíčky", nameChinese: "烧卖", signatureEmoji: "🦐", quantity: "3ks", itemCode: "S1", dietaryTags: ["contains-pork"], allergens: ["shellfish", "gluten", "soy"] },
  { id: "m_har_gow", name: "Har Gow", description: "Translucent crystal shrimp dumplings", price: 139, categoryId: "cat_dimsum", nameChinese: "虾饺", signatureEmoji: "🦐", quantity: "3ks", itemCode: "S2", dietaryTags: ["contains-seafood"], allergens: ["shellfish", "gluten"] },
  { id: "m_char_siu", name: "Char Siu Bao", description: "Fluffy BBQ pork steamed buns", price: 119, categoryId: "cat_dimsum", nameLocal: "Paos maso", nameChinese: "叉烧包", signatureEmoji: "🐖", quantity: "2ks", itemCode: "S3", dietaryTags: ["contains-pork"], allergens: ["gluten", "soy"], isFeatured: true },
  { id: "m_cheung_fun", name: "Cheung Fun", description: "Silky rice noodle rolls with prawn", price: 149, categoryId: "cat_dimsum", nameChinese: "肠粉", signatureEmoji: "🦐", itemCode: "S4", dietaryTags: ["contains-seafood"], allergens: ["shellfish", "gluten"] },
  { id: "m_spring_roll", name: "Crispy Spring Rolls", description: "Golden vegetable spring rolls, sweet-chili dip", price: 99, categoryId: "cat_dimsum", nameLocal: "Jarní závitky", nameChinese: "春卷", quantity: "3ks", itemCode: "S5", dietaryTags: ["vegetarian"], allergens: ["gluten", "sesame"] },

  // --- Dumplings ---
  { id: "m_gyoza", name: "Pork Gyoza", description: "Pan-fried Japanese dumplings, ponzu", price: 139, categoryId: "cat_dumplings", nameLocal: "Japonské knedlíčky", nameChinese: "饺子", signatureEmoji: "🐖", quantity: "5ks", itemCode: "D1", dietaryTags: ["contains-pork"], allergens: ["gluten", "soy", "sesame"] },
  { id: "m_potsticker", name: "Vegetable Potstickers", description: "Crispy-bottomed mushroom dumplings", price: 119, categoryId: "cat_dumplings", nameChinese: "锅贴", quantity: "5ks", itemCode: "D2", dietaryTags: ["vegan"], allergens: ["gluten", "soy"], isFeatured: true },
  { id: "m_xlb", name: "Xiao Long Bao", description: "Soup dumplings, pork & ginger broth", price: 159, categoryId: "cat_dumplings", nameChinese: "小笼包", signatureEmoji: "🐖", quantity: "4ks", itemCode: "D3", dietaryTags: ["contains-pork"], allergens: ["gluten", "soy"] },
  { id: "m_chili_dumpling", name: "Chili Oil Wontons", description: "Pork wontons in Sichuan chili oil", price: 129, categoryId: "cat_dumplings", nameChinese: "红油抄手", signatureEmoji: "🌶️", quantity: "6ks", itemCode: "D4", dietaryTags: ["contains-pork"], allergens: ["gluten", "sesame"] },

  // --- Noodles ---
  { id: "m_hand_pulled", name: "Hand-Pulled Beef Noodles", description: "Lanzhou-style, clear bone broth, chili", price: 189, categoryId: "cat_noodles", nameLocal: "Hovězí nudle", nameChinese: "兰州牛肉面", signatureEmoji: "🐂", itemCode: "N1", dietaryTags: ["contains-beef"], allergens: ["gluten"], isFeatured: true, portionGrams: 500, servingSize: "Large bowl", optionGroups: [{ key: "noodleType", label: "Noodle", values: ["thin", "flat", "thick", "hand-pulled"], required: true }, { key: "spiceLevel", label: "Spice", values: ["mild", "medium", "hot", "extra-hot"], required: true }] },
  { id: "m_pad_thai", name: "Pad Thai", description: "Stir-fried rice noodles, tamarind, peanuts", price: 169, categoryId: "cat_noodles", nameChinese: "泰式炒河粉", signatureEmoji: "🥜", itemCode: "N2", dietaryTags: ["contains-seafood"], allergens: ["peanuts", "shellfish", "egg"], portionGrams: 400 },
  { id: "m_lo_mein", name: "Cantonese Lo Mein", description: "Egg noodles, char siu & bok choy", price: 159, categoryId: "cat_noodles", nameChinese: "捞面", signatureEmoji: "🐖", itemCode: "N3", dietaryTags: ["contains-pork"], allergens: ["gluten", "egg", "soy"] },
  { id: "m_ramen", name: "Tonkotsu Ramen", description: "12-hr pork bone broth, soft egg, nori", price: 199, categoryId: "cat_noodles", nameChinese: "豚骨拉面", signatureEmoji: "🐖", itemCode: "N4", dietaryTags: ["contains-pork"], allergens: ["gluten", "egg", "soy"], portionGrams: 600, servingSize: "Large bowl" },
  { id: "m_singapore", name: "Singapore Rice Vermicelli", description: "Curry-spiced, shrimp & char siu", price: 159, categoryId: "cat_noodles", nameChinese: "新加坡米粉", signatureEmoji: "🦐", itemCode: "N5", dietaryTags: ["contains-pork", "contains-seafood"], allergens: ["shellfish", "gluten"] },

  // --- Rice ---
  { id: "m_yang_chow", name: "Yang Chow Fried Rice", description: "Wok-fried, shrimp, char siu & egg", price: 149, categoryId: "cat_rice", nameChinese: "扬州炒饭", signatureEmoji: "🦐", itemCode: "R1", dietaryTags: ["contains-pork", "contains-seafood"], allergens: ["egg", "soy", "shellfish"] },
  { id: "m_clay_pot", name: "Clay Pot Rice", description: "Crispy rice, Chinese sausage & chicken", price: 169, categoryId: "cat_rice", nameChinese: "煲仔饭", signatureEmoji: "🐔", itemCode: "R2", dietaryTags: ["contains-chicken", "contains-pork"], allergens: ["soy", "gluten"], portionGrams: 450 },
  { id: "m_gaifan", name: "Gai Fan", description: "Steamed rice with soy chicken & greens", price: 139, categoryId: "cat_rice", nameChinese: "鸡饭", signatureEmoji: "🐔", itemCode: "R3", dietaryTags: ["contains-chicken"], allergens: ["soy", "gluten"] },

  // --- Soups ---
  { id: "m_hot_sour", name: "Hot & Sour Soup", description: "Tofu, mushroom, bamboo, white pepper", price: 79, categoryId: "cat_soups", nameChinese: "酸辣汤", itemCode: "P1", dietaryTags: ["vegetarian"], allergens: ["soy"], portionGrams: 300 },
  { id: "m_wonton_soup", name: "Wonton Noodle Soup", description: "Pork wontons, egg noodles, bok choy", price: 129, categoryId: "cat_soups", nameChinese: "云吞汤面", signatureEmoji: "🐖", itemCode: "P2", dietaryTags: ["contains-pork"], allergens: ["gluten", "egg"], portionGrams: 450 },
  { id: "m_tom_yum", name: "Tom Yum Soup", description: "Spicy-sour, prawns & straw mushroom", price: 139, categoryId: "cat_soups", nameChinese: "冬阴功", signatureEmoji: "🦐", itemCode: "P3", dietaryTags: ["contains-seafood"], allergens: ["shellfish"], isFeatured: true },

  // --- Drinks ---
  { id: "m_bubble_tea", name: "Classic Bubble Tea", description: "Brown-sugar milk tea, tapioca pearls", price: 79, categoryId: "cat_drinks", nameLocal: "Bubble tea", nameChinese: "珍珠奶茶", itemCode: "B1", dietaryTags: ["vegetarian"], allergens: ["dairy"], isSweet: true, optionGroups: [{ key: "temperature", label: "Temp", values: ["hot", "iced"], required: true }, { key: "sugar", label: "Sugar", values: ["0%", "30%", "50%", "100%"], required: true }] },
  { id: "m_jasmine", name: "Jasmine Tea", description: "Hot fragrant green tea, refillable", price: 59, categoryId: "cat_drinks", nameChinese: "茉莉花茶", itemCode: "B2", dietaryTags: ["vegan", "gluten-free"] },
  { id: "m_thai_iced", name: "Thai Iced Tea", description: "Sweet condensed-mile tea over ice", price: 69, categoryId: "cat_drinks", nameChinese: "泰式冰茶", itemCode: "B3", dietaryTags: ["vegetarian"], allergens: ["dairy"], isSweet: true },
  { id: "m_calpis", name: "Calpis Soda", description: "Japanese cultured-milk soda", price: 59, categoryId: "cat_drinks", itemCode: "B4", dietaryTags: ["vegetarian"], allergens: ["dairy"], isSweet: true },

  // --- Dessert ---
  { id: "m_mango_pudding", name: "Mango Pudding", description: "Silky mango purée, evaporated milk", price: 89, categoryId: "cat_dessert", nameChinese: "芒果布丁", itemCode: "E1", dietaryTags: ["vegetarian", "gluten-free"], allergens: ["dairy"], isSweet: true },
  { id: "m_egg_tart", name: "Egg Tart", description: "Flaky pastry, custard, caramelized top", price: 79, categoryId: "cat_dessert", nameChinese: "蛋挞", itemCode: "E2", dietaryTags: ["vegetarian"], allergens: ["gluten", "egg", "dairy"], isSweet: true },
  { id: "m_sesame_ball", name: "Sesame Rice Ball", description: "Black-sesame filling, glutinous rice", price: 69, categoryId: "cat_dessert", nameChinese: "煎堆", itemCode: "E3", dietaryTags: ["vegan"], allergens: ["sesame"], isSweet: true },
];

const db = getDb();

const insertCat = db.prepare(
  `INSERT INTO categories (id, name, displayName, displayNameLocal, subtitle, sortOrder, isActive)
   VALUES (@id, @name, @displayName, @displayNameLocal, @subtitle, @sortOrder, @isActive)`,
);
const insertItem = db.prepare(
  `INSERT INTO menu_items (id, name, description, price, categoryId, isAvailable, sortOrder, imageUrl, allergens, nameLocal, nameChinese, signatureEmoji, quantity, isSweet, isFeatured, isGlutenFree, portionGrams, servingSize, priceTiers, itemCode, optionGroups, dietaryTags, createdAt, updatedAt)
   VALUES (@id, @name, @description, @price, @categoryId, 1, @sortOrder, NULL, @allergens, @nameLocal, @nameChinese, @signatureEmoji, @quantity, @isSweet, @isFeatured, @isGlutenFree, @portionGrams, @servingSize, @priceTiers, @itemCode, @optionGroups, @dietaryTags, @now, @now)`,
);
const insertStaff = db.prepare(
  `INSERT INTO staff (id, name, role, pin, isActive, createdAt) VALUES (@id, @name, @role, @pin, 1, @now)`,
);

const seed = db.transaction(() => {
  for (const c of categories) insertCat.run(c);
  let i = 0;
  for (const it of items) {
    insertItem.run({
      id: it.id,
      name: it.name,
      description: it.description ?? null,
      price: it.price,
      categoryId: it.categoryId,
      allergens: JSON.stringify(it.allergens ?? []),
      nameLocal: it.nameLocal ?? null,
      nameChinese: it.nameChinese ?? null,
      signatureEmoji: it.signatureEmoji ?? null,
      quantity: it.quantity ?? null,
      isSweet: it.isSweet ? 1 : 0,
      isFeatured: it.isFeatured ? 1 : 0,
      isGlutenFree: it.isGlutenFree ? 1 : 0,
      portionGrams: it.portionGrams ?? null,
      servingSize: it.servingSize ?? null,
      priceTiers: JSON.stringify(it.priceTiers ?? []),
      itemCode: it.itemCode ?? null,
      optionGroups: JSON.stringify(it.optionGroups ?? []),
      dietaryTags: JSON.stringify(it.dietaryTags ?? []),
      sortOrder: i++,
      now,
    });
  }
  insertStaff.run({ id: "staff_owner", name: "Owner", role: "owner", pin: "hash:owner", now });
  insertStaff.run({ id: "staff_kitchen", name: "Chef", role: "kitchen", pin: "hash:kitchen", now });
});

seed();
console.log(`Seeded ${categories.length} categories, ${items.length} menu items, 2 staff.`);
