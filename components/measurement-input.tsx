"use client";

/**
 * components/measurement-input.tsx
 *
 * Intelligent Measurement System input component.
 * Dynamically switches UI between Weight Slider/Input, Volume Input,
 * or Horizontal Quantity Steppers (Eggs, Bananas, Rotis, Bowls, Slices, etc.)
 * based on food.measurement.type.
 */

import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Minus, Plus, Scale, Volume2 } from "lucide-react";
import type { Food } from "@/types/food";
import { convertMeasurementToGrams } from "@/lib/nutrition";

interface MeasurementInputProps {
  food: Partial<Food>;
  value: number | undefined;
  onChange: (quantity: number, calculatedGrams: number) => void;
  className?: string;
}

export function MeasurementInput({
  food,
  value,
  onChange,
  className = "",
}: MeasurementInputProps) {
  const measurement = food.measurement;
  const mType = (measurement?.type || food.unit || "grams").toLowerCase();

  // Unit display title mapping
  const { unitLabel, pluralLabel, sectionTitle } = useMemo(() => {
    if (measurement?.displayUnit) {
      const d = measurement.displayUnit;
      return { unitLabel: d, pluralLabel: `${d}s`, sectionTitle: `${d}` };
    }
    const nameLower = food.name?.toLowerCase() ?? "";
    if (mType === "grams" || mType === "g") return { unitLabel: "g", pluralLabel: "g", sectionTitle: "Weight" };
    if (mType === "ml") return { unitLabel: "ml", pluralLabel: "ml", sectionTitle: "Volume" };
    if (mType === "piece") {
      if (nameLower.includes("egg")) return { unitLabel: "Egg", pluralLabel: "Eggs", sectionTitle: "Eggs" };
      if (nameLower.includes("banana")) return { unitLabel: "Banana", pluralLabel: "Bananas", sectionTitle: "Bananas" };
      if (nameLower.includes("apple")) return { unitLabel: "Apple", pluralLabel: "Apples", sectionTitle: "Apples" };
      if (nameLower.includes("roti") || nameLower.includes("chapati")) return { unitLabel: "Roti", pluralLabel: "Rotis", sectionTitle: "Rotis" };
      if (nameLower.includes("burger")) return { unitLabel: "Burger", pluralLabel: "Burgers", sectionTitle: "Burgers" };
      if (nameLower.includes("sandwich")) return { unitLabel: "Sandwich", pluralLabel: "Sandwiches", sectionTitle: "Sandwiches" };
      return { unitLabel: "Piece", pluralLabel: "Pieces", sectionTitle: "Quantity" };
    }
    if (mType === "slice") return { unitLabel: "Slice", pluralLabel: "Slices", sectionTitle: "Slices" };
    if (mType === "cup") return { unitLabel: "Cup", pluralLabel: "Cups", sectionTitle: "Cups" };
    if (mType === "bowl") return { unitLabel: "Bowl", pluralLabel: "Bowls", sectionTitle: "Bowls" };
    if (mType === "plate") return { unitLabel: "Plate", pluralLabel: "Plates", sectionTitle: "Plates" };
    if (mType === "packet") return { unitLabel: "Packet", pluralLabel: "Packets", sectionTitle: "Packets" };
    if (mType === "tablespoon" || mType === "tbsp") return { unitLabel: "tbsp", pluralLabel: "tbsp", sectionTitle: "Tablespoons" };
    if (mType === "teaspoon" || mType === "tsp") return { unitLabel: "tsp", pluralLabel: "tsp", sectionTitle: "Teaspoons" };

    return { unitLabel: mType, pluralLabel: `${mType}s`, sectionTitle: mType };
  }, [measurement, mType, food.name]);

  const isWeight = mType === "grams" || mType === "g";
  const isVolume = mType === "ml";
  const isWeightOrVolume = isWeight || isVolume;

  // Initial quantity state fallback
  const currentQuantity = value && value > 0
    ? value
    : isWeightOrVolume
    ? food.defaultServing ?? 100
    : food.defaultServing ?? 1;

  // Converted gram weight calculation
  const calculatedGrams = useMemo(
    () => convertMeasurementToGrams(currentQuantity, measurement, food.unit, food.defaultServing ?? 100),
    [currentQuantity, measurement, food.unit, food.defaultServing],
  );

  // Sync parent on mount / food change
  useEffect(() => {
    if (value === undefined || value <= 0) {
      onChange(currentQuantity, calculatedGrams);
    }
  }, [food.id]);

  function handleQuantityChange(newQty: number) {
    const validQty = Math.max(0.1, Math.round(newQty * 10) / 10);
    const grams = convertMeasurementToGrams(validQty, measurement, food.unit, food.defaultServing ?? 100);
    onChange(validQty, grams);
  }

  // Generate portion quick select chips from measurement.portionOptions or food.servingOptions
  const portionChips = useMemo(() => {
    if (measurement?.portionOptions && measurement.portionOptions.length > 0) {
      return measurement.portionOptions.map((opt) => {
        if (typeof opt === "number") {
          return {
            val: opt,
            label: isWeightOrVolume
              ? `${opt}${unitLabel}`
              : `${opt} ${opt === 1 ? unitLabel : pluralLabel}`,
          };
        }
        return { val: opt.grams, label: opt.label };
      });
    }

    if (food.servingOptions && food.servingOptions.length > 0) {
      return food.servingOptions.map((opt) => ({
        val: isWeightOrVolume
          ? opt.grams
          : Math.round(opt.grams / (measurement?.averageWeight || food.defaultServing || 50)),
        label: opt.label,
      }));
    }

    // Smart default fallback chips
    if (!isWeightOrVolume) {
      return [1, 2, 3, 4].map((qty) => ({
        val: qty,
        label: `${qty} ${qty === 1 ? unitLabel : pluralLabel}`,
      }));
    } else {
      const def = food.defaultServing || 100;
      return [Math.round(def * 0.5), def, Math.round(def * 1.5), Math.round(def * 2)].map((val) => ({
        val,
        label: `${val}${unitLabel}`,
      }));
    }
  }, [measurement, food.servingOptions, isWeightOrVolume, unitLabel, pluralLabel, food.defaultServing]);

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Header Label */}
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-sm font-medium text-white/80">
          {isWeight && <Scale size={14} className="text-cyan-400" />}
          {isVolume && <Volume2 size={14} className="text-violet-400" />}
          <span>{sectionTitle}</span>
        </label>
        {!isWeightOrVolume && (
          <span className="rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            ≈ {calculatedGrams}g
          </span>
        )}
      </div>

      {/* Input Component Variant */}
      {isWeightOrVolume ? (
        <div className="space-y-3">
          {/* Large Number Input */}
          <div className="relative">
            <input
              type="number"
              step="1"
              value={currentQuantity || ""}
              onChange={(e) => handleQuantityChange(Number(e.target.value))}
              placeholder={`e.g. ${food.defaultServing || 100}`}
              className="nw-input h-12 w-full rounded-full pl-5 pr-14 font-display text-lg font-bold text-white bg-white/5 border border-white/10 focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/50"
            />
            <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-xs font-semibold text-white/50 uppercase">
              {unitLabel}
            </span>
          </div>

          {/* Modern Range Slider for Weight */}
          {isWeight && (
            <div className="px-1 pt-1">
              <input
                type="range"
                min={10}
                max={Math.max(500, (food.defaultServing || 100) * 3)}
                step={5}
                value={currentQuantity || 100}
                onChange={(e) => handleQuantityChange(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/10 accent-cyan-400 focus:outline-none"
              />
            </div>
          )}
        </div>
      ) : (
        /* Horizontal Quantity Stepper Component */
        <div className="flex items-center gap-3">
          <div className="flex h-12 flex-1 items-center justify-between rounded-full border border-white/15 bg-white/5 px-2 backdrop-blur-xl shadow-glow">
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => handleQuantityChange(Math.max(1, currentQuantity - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:bg-white/30"
            >
              <Minus size={15} />
            </motion.button>

            <motion.div
              key={currentQuantity}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.15 }}
              className="flex items-baseline gap-1.5 px-4 font-display text-xl font-bold text-white"
            >
              <span>{currentQuantity}</span>
              <span className="text-xs font-medium text-white/60">
                {currentQuantity === 1 ? unitLabel : pluralLabel}
              </span>
            </motion.div>

            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => handleQuantityChange(currentQuantity + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:bg-white/30"
            >
              <Plus size={15} />
            </motion.button>
          </div>
        </div>
      )}

      {/* Portion Quick-Select Chips */}
      {portionChips.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {portionChips.map((chip, idx) => {
            const isSelected = Math.abs(currentQuantity - chip.val) < 0.1;
            return (
              <motion.button
                key={`${chip.label}-${idx}`}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => handleQuantityChange(chip.val)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-gradient-to-r from-violet-500 to-cyan-400 text-white shadow-glow"
                    : "border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                {chip.label}
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}
