export type ThemeMode = "dark" | "light";

export type Metric = {
  label: string;
  value: number;
  unit: string;
  delta: string;
  accent: "violet" | "cyan" | "mint" | "amber" | "coral";
};

export type Meal = {
  id: string;
  name: string;
  mealType: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  water: number;
  cost: number;
  efficiency: number;
  color: string;
  description: string;
};

export type Insight = {
  title: string;
  description: string;
  type: "success" | "warning" | "info";
  label: string;
};

export type ChartPoint = {
  label: string;
  budget: number;
  calories: number;
  protein: number;
  water: number;
  efficiency: number;
};

export type Goal = {
  label: string;
  current: number;
  target: number;
  unit: string;
  tone: "violet" | "cyan" | "mint" | "amber";
};

export type NavigationItem = {
  label: string;
  href: string;
  icon: string;
};
