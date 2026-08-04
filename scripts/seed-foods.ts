/**
 * scripts/seed-foods.ts
 *
 * Production-Ready NutriWallet Food Database Seeder.
 * Reads all JSON files in scripts/data/, validates objects, avoids duplicates,
 * and updates/inserts measurement metadata into MongoDB Atlas.
 *
 * Usage: npm run seed
 */

import mongoose from "mongoose";
import { readFileSync, readdirSync, existsSync } from "fs";
import { resolve, join } from "path";

// ─── Load Environment Variables ───────────────────────────────────────────────

try {
  const envPath = resolve(process.cwd(), ".env.local");
  if (existsSync(envPath)) {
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
  }
} catch {
  // Rely on existing process.env
}

import { Food } from "../models/Food";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("❌ MONGODB_URI is not defined in environment variables.");
  process.exit(1);
}

// ─── Mappings & Normalizers ───────────────────────────────────────────────────

const VALID_CATEGORIES = [
  "Protein",
  "Grains",
  "Vegetables",
  "Fruits",
  "Dairy",
  "Nuts & Seeds",
  "Legumes",
  "Beverages",
  "Snacks",
  "Custom",
] as const;

function normalizeCategory(rawCat?: string): typeof VALID_CATEGORIES[number] {
  if (!rawCat) return "Snacks";
  const catMap: Record<string, typeof VALID_CATEGORIES[number]> = {
    Protein: "Protein",
    Grains: "Grains",
    Vegetables: "Vegetables",
    Fruits: "Fruits",
    Dairy: "Dairy",
    "Nuts & Seeds": "Nuts & Seeds",
    Pulses: "Legumes",
    Legumes: "Legumes",
    Beverages: "Beverages",
    "Indian Meals": "Snacks",
    "Fast Food": "Snacks",
    "Packaged Foods": "Snacks",
    Snacks: "Snacks",
  };
  return catMap[rawCat] || "Snacks";
}

function normalizeUnit(rawUnit?: string): "g" | "ml" | "piece" | "cup" | "tbsp" | "tsp" {
  if (!rawUnit) return "g";
  const u = rawUnit.toLowerCase();
  if (u === "grams" || u === "g") return "g";
  if (u === "ml") return "ml";
  if (u === "tablespoon" || u === "tbsp") return "tbsp";
  if (u === "teaspoon" || u === "tsp") return "tsp";
  if (u === "cup") return "cup";
  return "piece";
}

// ─── Seeder Main Logic ────────────────────────────────────────────────────────

async function seed() {
  let filesRead = 0;
  let foodsFound = 0;
  let insertedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  const dataDir = resolve(process.cwd(), "scripts/data");

  if (!existsSync(dataDir)) {
    console.error(`❌ Directory not found: ${dataDir}`);
    process.exit(1);
  }

  const jsonFiles = readdirSync(dataDir).filter((file) => file.endsWith(".json"));
  filesRead = jsonFiles.length;

  const candidateFoods: any[] = [];

  // Read every JSON file inside scripts/data
  for (const file of jsonFiles) {
    try {
      const filePath = join(dataDir, file);
      const content = readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(content);

      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item === "object") {
            if (Array.isArray(item.items)) {
              for (const subItem of item.items) {
                candidateFoods.push({
                  ...subItem,
                  brand: subItem.brand || item.restaurant,
                  category: subItem.category || "Fast Food",
                });
              }
            } else {
              candidateFoods.push(item);
            }
          }
        }
      }
    } catch (err) {
      console.error(`Error reading JSON file ${file}:`, err);
      errorCount++;
    }
  }

  foodsFound = candidateFoods.length;

  // Validate objects and format for Mongoose model
  const validDocList: any[] = [];
  const candidateNames = new Set<string>();

  for (const item of candidateFoods) {
    try {
      const name = item.name?.trim();
      const nutrition = item.nutritionPer100 || item.nutritionPer100g || {
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
        fiber: item.fiber ?? 0,
      };

      const measurement = item.measurement;
      const defaultServing = item.defaultServing ?? item.servingSize ?? item.measurement?.averageWeight ?? 100;
      const trackCost = item.trackCost !== undefined ? Boolean(item.trackCost) : true;
      const isCustom = item.isCustom !== undefined ? Boolean(item.isCustom) : false;

      // Validation requirements
      if (
        !name ||
        !nutrition ||
        typeof nutrition.calories !== "number" ||
        typeof nutrition.protein !== "number" ||
        typeof nutrition.carbs !== "number" ||
        typeof nutrition.fat !== "number" ||
        defaultServing === undefined ||
        defaultServing === null
      ) {
        errorCount++;
        continue;
      }

      const rawUnit = typeof measurement === "object" ? measurement.type : item.unit || "g";
      const unit = normalizeUnit(rawUnit);
      const category = normalizeCategory(item.category);

      let servingOptions: any[] | undefined = undefined;
      if (measurement?.portionOptions && Array.isArray(measurement.portionOptions)) {
        servingOptions = measurement.portionOptions.map((opt: any) =>
          typeof opt === "number"
            ? { label: `${opt}${unit}`, grams: opt }
            : { label: String(opt.label || opt.grams), grams: Number(opt.grams || opt) },
        );
      }

      const doc = {
        name,
        category,
        unit,
        displayUnit: typeof measurement === "object" ? measurement.displayUnit : item.displayUnit,
        brand: item.brand || undefined,
        emoji: item.emoji || "🍽️",
        nutritionPer100g: {
          calories: Number(nutrition.calories),
          protein: Number(nutrition.protein),
          carbs: Number(nutrition.carbs),
          fat: Number(nutrition.fat),
          fiber: Number(nutrition.fiber || 0),
        },
        defaultServing: Number(defaultServing),
        servingOptions,
        measurement: measurement || {
          type: unit === "g" ? "grams" : unit,
          averageWeight: Number(defaultServing),
          displayUnit: typeof measurement === "object" ? measurement.displayUnit : item.displayUnit,
          portionOptions: measurement?.portionOptions,
        },
        image: item.image || undefined,
        categoryColor: item.categoryColor || undefined,
        trackCost,
        favorite: false,
        isCustom,
      };

      // Check if duplicate within candidate payload
      if (candidateNames.has(name.toLowerCase())) {
        skippedCount++;
        continue;
      }

      candidateNames.add(name.toLowerCase());
      validDocList.push(doc);
    } catch {
      errorCount++;
    }
  }

  // Connect to DB and bulk upsert foods with measurement object
  try {
    const mongoUri = MONGODB_URI!;
    await mongoose.connect(mongoUri);

    const bulkOps = validDocList.map((doc) => ({
      updateOne: {
        filter: { name: doc.name, isCustom: false },
        update: { $set: doc },
        upsert: true,
      },
    }));

    if (bulkOps.length > 0) {
      const res = await Food.bulkWrite(bulkOps);
      insertedCount = res.upsertedCount;
      skippedCount = res.modifiedCount + res.matchedCount - res.upsertedCount;
    }

    await mongoose.connection.close();
  } catch (dbErr) {
    console.error("Database operation error:", dbErr);
    errorCount++;
  }

  // Display Output in requested format
  console.log("================================");
  console.log("NutriWallet Food Seeder");
  console.log("================================");
  console.log(`Files Read  : ${filesRead}`);
  console.log(`Foods Found : ${foodsFound}`);
  console.log(`Inserted    : ${insertedCount}`);
  console.log(`Skipped     : ${skippedCount}`);
  console.log(`Errors      : ${errorCount}`);
  console.log("Seed Complete ✅");
  console.log("================================");

  process.exit(0);
}

seed();
