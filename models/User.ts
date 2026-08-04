/**
 * models/User.ts
 *
 * Mongoose User schema with automatic password hashing via bcrypt.
 * Uses a guard against model re-compilation during Next.js hot-reload.
 */

import mongoose, { type Document, type Model, Schema } from "mongoose";
import bcrypt from "bcryptjs";
import type { DailyGoals, BodyInfo } from "@/types/auth";

// ─── Constants ────────────────────────────────────────────────────────────────

const SALT_ROUNDS = 12;

const DEFAULT_DAILY_GOALS: DailyGoals = {
  calories: 2000,
  protein: 150,
  carbs: 250,
  fat: 65,
  fiber: 25,
  water: 2500,
};

// ─── Document interface ───────────────────────────────────────────────────────

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  avatar?: string;
  monthlyBudget: number;
  dailyBudget: number;
  dailyGoals: DailyGoals;
  bodyInfo: BodyInfo;
  isOnboardingCompleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

// ─── Sub-schemas ──────────────────────────────────────────────────────────────

const dailyGoalsSchema = new Schema<DailyGoals>(
  {
    calories: { type: Number, default: 2000, min: 0 },
    protein:  { type: Number, default: 150,  min: 0 },
    carbs:    { type: Number, default: 250,  min: 0 },
    fat:      { type: Number, default: 65,   min: 0 },
    fiber:    { type: Number, default: 25,   min: 0 },
    water:    { type: Number, default: 2500, min: 0 },
  },
  { _id: false },
);

const bodyInfoSchema = new Schema<BodyInfo>(
  {
    currentWeight: { type: Number, min: 0, default: undefined },
    targetWeight:  { type: Number, min: 0, default: undefined },
    height:        { type: Number, min: 0, default: undefined },
  },
  { _id: false },
);

// ─── Main schema ──────────────────────────────────────────────────────────────

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [60, "Name must be at most 60 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },
    avatar: {
      type: String,
      default: undefined,
    },
    monthlyBudget: {
      type: Number,
      default: 500,
      min: [0, "Monthly budget cannot be negative"],
    },
    dailyBudget: {
      type: Number,
      default: 0,
      min: [0, "Daily budget cannot be negative"],
    },
    dailyGoals: {
      type: dailyGoalsSchema,
      default: () => ({ ...DEFAULT_DAILY_GOALS }),
    },
    bodyInfo: {
      type: bodyInfoSchema,
      default: () => ({}),
    },
    isOnboardingCompleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret["id"] = (ret["_id"] as { toString(): string }).toString();
        delete ret["_id"];
        delete ret["__v"];
        delete ret["password"];
        return ret;
      },
    },
  },
);

// ─── Hooks ────────────────────────────────────────────────────────────────────

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

// ─── Methods ──────────────────────────────────────────────────────────────────

userSchema.methods.comparePassword = async function (
  candidate: string,
): Promise<boolean> {
  return bcrypt.compare(candidate, this.password as string);
};

// ─── Model (singleton guard) ──────────────────────────────────────────────────

if (process.env.NODE_ENV === "development") {
  delete mongoose.models["User"];
}

export const User: Model<IUser> = mongoose.model<IUser>("User", userSchema);
