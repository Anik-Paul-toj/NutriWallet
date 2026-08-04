"use client";

/**
 * components/measurement-input.tsx
 *
 * Dynamic, intelligent food measurement component.
 * Automatically adapts UI (number input, volume input, or quantity stepper)
 * based on food.measurement.type or food.unit.
 */

import { useEffect, useMemo } from "react";
import { Minus, Plus } from "lucide-react";
import { Input } from "@/components/input";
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

  // Unit label display mapping
  const unitLabel = useMemo(() => {
    if (measurement?.displayUnit) return measurement.displayUnit;
    if (mType === "grams" || mType === "g") return "g";
    if (mType === "ml") return "ml";
    if (mType === "piece") return food.name?.toLowerCase().includes("egg") ? "Egg" : "Piece";
    if (mType === "slice") return "Slice";
    if (mType === "cup") return "Cup";
    if (mType === "bowl") return "Bowl";
    if (mType === "plate") return "Plate";
    if (mType === "packet") return "Packet";
    if (mType === "tablespoon" || mType === "tbsp") return "tbsp";
    if (mType === "teaspoon" || mType === "tsp") return "tsp";
    return mType;
  }, [measurement, mType, food.name]);

  const isWeightOrVolume = mType === "grams" || mType === "g" || mType === "ml";

  // Initial default value fallback
  const currentQuantity = value && value > 0
    ? value
    : isWeightOrVolume
    ? food.defaultServing ?? 100
    : food.defaultServing ?? 1;

  // Calculate equivalent grams
  const calculatedGrams = useMemo(
    () => convertMeasurementToGrams(currentQuantity, measurement, food.unit, food.defaultServing ?? 100),
    [currentQuantity, measurement, food.unit, food.defaultServing],
  );

  // Notify parent on mount or food change if value was undefined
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

  // Portion options list extraction
  const portionChips = useMemo(() => {
    if (measurement?.portionOptions && measurement.portionOptions.length > 0) {
      return measurement.portionOptions.map((opt) => {
        if (typeof opt === "number") {
          return {
            val: opt,
            label: isWeightOrVolume ? `${opt}${unitLabel}` : `${opt} ${unitLabel}${opt > 1 ? "s" : ""}`,
          };
        }
        return { val: opt.grams, label: opt.label };
      });
    }

    if (food.servingOptions && food.servingOptions.length > 0) {
      return food.servingOptions.map((opt) => ({
        val: isWeightOrVolume ? opt.grams : Math.round(opt.grams / (measurement?.averageWeight || food.defaultServing || 50)),
        label: opt.label,
      }));
    }

    // Default portion chips generator
    if (!isWeightOrVolume) {
      return [1, 2, 3, 4, 5].map((qty) => ({
        val: qty,
        label: `${qty} ${unitLabel}${qty > 1 ? "s" : ""}`,
      }));
    } else {
      const def = food.defaultServing || 100;
      return [Math.round(def * 0.5), def, Math.round(def * 1.5), Math.round(def * 2)].map((val) => ({
        val,
        label: `${val}${unitLabel}`,
      }));
    }
  }, [measurement, food.servingOptions, isWeightOrVolume, unitLabel, food.defaultServing]);

  return (
    <div className={`space-y-2.5 ${className}`}>
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-white/80">
          Portion / Measurement ({unitLabel})
        </label>
        {!isWeightOrVolume && (
          <span className="rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            ≈ {calculatedGrams}g total
          </span>
        )}
      </div>

      {isWeightOrVolume ? (
        /* Grams / ML Number Input */
        <div className="relative">
          <Input
            type="number"
            step="1"
            value={currentQuantity || ""}
            onChange={(e) => handleQuantityChange(Number(e.target.value))}
            placeholder={`e.g. ${food.defaultServing || 100}`}
            className="pr-12"
          />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-white/50 uppercase">
            {unitLabel}
          </span>
        </div>
      ) : (
        /* Stepper Control for Count/Portion Foods */
        <div className="flex items-center gap-3">
          <div className="flex h-11 flex-1 items-center justify-between rounded-full border border-white/10 bg-white/5 px-2 backdrop-blur-xl">
            <button
              type="button"
              onClick={() => handleQuantityChange(Math.max(1, currentQuantity - 1))}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
            >
              <Minus size={14} />
            </button>
            <div className="flex items-baseline gap-1.5 px-4 font-display text-lg font-bold text-white">
              <span>{currentQuantity}</span>
              <span className="text-xs font-medium text-white/60">
                {unitLabel}{currentQuantity > 1 && !unitLabel.endsWith("s") ? "s" : ""}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleQuantityChange(currentQuantity + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Portion Quick-Select Chips */}
      {portionChips.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {portionChips.map((chip, idx) => {
            const isSelected = currentQuantity === chip.val;
            return (
              <button
                key={`${chip.label}-${idx}`}
                type="button"
                onClick={() => handleQuantityChange(chip.val)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-gradient-to-r from-violet-500 to-cyan-400 text-white shadow-glow"
                    : "border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
