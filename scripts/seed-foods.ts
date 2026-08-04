/**
 * scripts/seed-foods.ts
 *
 * Seeds the Food Master Database with default Indian foods.
 * Safe to run multiple times — uses upsert to avoid duplicates.
 *
 * Usage: npm run seed:foods
 */

import mongoose from "mongoose";
import { readFileSync } from "fs";
import { resolve } from "path";

// ─── Load .env.local manually (tsx doesn't auto-load it) ─────────────────────

try {
  const envPath = resolve(process.cwd(), ".env.local");
  const lines = readFileSync(envPath, "utf-8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
} catch {
  // .env.local not found — rely on environment variables already set
}

import { Food } from "../models/Food";

const MONGODB_URI = process.env.MONGODB_URI!;

if (!MONGODB_URI) {
  console.error("❌ MONGODB_URI is not defined in environment variables");
  process.exit(1);
}

// ─── Default Foods ────────────────────────────────────────────────────────────

const defaultFoods = [
  {
    name: "Nutrela Soya Chunks",
    category: "Protein",
    unit: "g",
    displayUnit: "bowl",
    brand: "Nutrela",
    emoji: "🥩",
    nutritionPer100g: { calories: 354.14, protein: 53.19, carbs: 33.5, fat: 0.82, fiber: 0 },
    defaultServing: 50,
    servingOptions: [
      { label: "1 small bowl", grams: 50 },
      { label: "1 medium bowl", grams: 100 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Daliya (Broken Wheat)",
    category: "Grains",
    unit: "g",
    displayUnit: "bowl",
    emoji: "🌾",
    nutritionPer100g: { calories: 372.68, protein: 12.15, carbs: 76.59, fat: 1.33, fiber: 6.68 },
    defaultServing: 100,
    servingOptions: [
      { label: "1 small bowl", grams: 80 },
      { label: "1 medium bowl", grams: 100 },
      { label: "1 large bowl", grams: 150 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Cooked Rice (White)",
    category: "Grains",
    unit: "g",
    displayUnit: "bowl",
    emoji: "🍚",
    nutritionPer100g: { calories: 130, protein: 2.7, carbs: 28.2, fat: 0.3, fiber: 0.4 },
    defaultServing: 150,
    servingOptions: [
      { label: "1 small bowl (katori)", grams: 100 },
      { label: "1 medium bowl", grams: 150 },
      { label: "1 large bowl", grams: 200 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Chicken Breast (Raw)",
    category: "Protein",
    unit: "g",
    emoji: "🍗",
    nutritionPer100g: { calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0 },
    defaultServing: 150,
    servingOptions: [
      { label: "1 small piece", grams: 100 },
      { label: "1 medium piece", grams: 150 },
      { label: "1 large piece", grams: 200 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Whole Egg (Raw)",
    category: "Protein",
    unit: "piece",
    displayUnit: "egg",
    emoji: "🥚",
    nutritionPer100g: { calories: 143, protein: 12.6, carbs: 0.7, fat: 9.5, fiber: 0 },
    defaultServing: 1,
    servingOptions: [
      { label: "1 egg (medium)", grams: 50 },
      { label: "2 eggs", grams: 100 },
      { label: "3 eggs", grams: 150 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Moong Dal (Cooked)",
    category: "Legumes",
    unit: "g",
    displayUnit: "bowl",
    emoji: "🫘",
    nutritionPer100g: { calories: 105, protein: 7.0, carbs: 19.15, fat: 0.38, fiber: 7.6 },
    defaultServing: 150,
    servingOptions: [
      { label: "1 small bowl", grams: 100 },
      { label: "1 medium bowl", grams: 150 },
      { label: "1 large bowl", grams: 200 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Rolled Oats",
    category: "Grains",
    unit: "g",
    displayUnit: "bowl",
    emoji: "🥣",
    nutritionPer100g: { calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9, fiber: 10.6 },
    defaultServing: 50,
    servingOptions: [
      { label: "1 small bowl", grams: 40 },
      { label: "1 medium bowl", grams: 50 },
      { label: "1 large bowl", grams: 80 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Paneer",
    category: "Dairy",
    unit: "g",
    emoji: "🧈",
    nutritionPer100g: { calories: 265, protein: 18.3, carbs: 1.2, fat: 20.8, fiber: 0 },
    defaultServing: 100,
    servingOptions: [
      { label: "1 small cube (50g)", grams: 50 },
      { label: "1 medium cube (100g)", grams: 100 },
      { label: "1 large portion (150g)", grams: 150 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Banana",
    category: "Fruits",
    unit: "piece",
    displayUnit: "banana",
    emoji: "🍌",
    nutritionPer100g: { calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3, fiber: 2.6 },
    defaultServing: 1,
    servingOptions: [
      { label: "1 small banana", grams: 90 },
      { label: "1 medium banana", grams: 120 },
      { label: "1 large banana", grams: 150 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Milk (Full Fat)",
    category: "Dairy",
    unit: "ml",
    displayUnit: "glass",
    emoji: "🥛",
    nutritionPer100g: { calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3, fiber: 0 },
    defaultServing: 250,
    servingOptions: [
      { label: "1 small glass", grams: 150 },
      { label: "1 medium glass", grams: 250 },
      { label: "1 large glass", grams: 350 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Curd (Dahi)",
    category: "Dairy",
    unit: "g",
    displayUnit: "bowl",
    emoji: "🥛",
    nutritionPer100g: { calories: 60, protein: 3.5, carbs: 4.7, fat: 3.3, fiber: 0 },
    defaultServing: 100,
    servingOptions: [
      { label: "1 small bowl", grams: 80 },
      { label: "1 medium bowl", grams: 100 },
      { label: "1 large bowl", grams: 150 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
  {
    name: "Mixed Vegetables (Cooked)",
    category: "Vegetables",
    unit: "g",
    displayUnit: "bowl",
    emoji: "🥗",
    nutritionPer100g: { calories: 65, protein: 2.6, carbs: 13.2, fat: 0.5, fiber: 4.0 },
    defaultServing: 150,
    servingOptions: [
      { label: "1 small bowl", grams: 100 },
      { label: "1 medium bowl", grams: 150 },
      { label: "1 large bowl", grams: 200 },
    ],
    trackCost: true,
    favorite: false,
    isCustom: false,
  },
];

// ─── Seed Function ────────────────────────────────────────────────────────────

async function seedFoods() {
  try {
    console.log("🔌 Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    console.log("\n📦 Seeding foods...");

    let insertedCount = 0;
    let updatedCount = 0;

    for (const foodData of defaultFoods) {
      const result = await Food.updateOne(
        { name: foodData.name, isCustom: false },
        { $setOnInsert: foodData },
        { upsert: true }
      );

      if (result.upsertedCount > 0) {
        console.log(`  ✓ Inserted: ${foodData.emoji || "📦"} ${foodData.name}`);
        insertedCount++;
      } else {
        console.log(`  • Skipped (already exists): ${foodData.name}`);
        updatedCount++;
      }
    }

    console.log("\n✨ Seeding complete!");
    console.log(`   ${insertedCount} foods inserted`);
    console.log(`   ${updatedCount} foods already existed`);
    console.log(`   ${defaultFoods.length} total foods in master database\n`);

    await mongoose.connection.close();
    console.log("🔌 Database connection closed");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Seeding failed:", error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

// ─── Run ──────────────────────────────────────────────────────────────────────

seedFoods();
