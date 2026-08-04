import type { ChartPoint, Goal, Insight, Meal, Metric, NavigationItem } from "@/types/nutrition";

export const navigationItems: NavigationItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "layout-dashboard" },
  { label: "Meals", href: "/meals", icon: "salad" },
  { label: "Progress", href: "/progress", icon: "trending-up" },
  { label: "Goals", href: "/goals", icon: "target" },
  { label: "Profile", href: "/profile", icon: "user-round" },
  { label: "Settings", href: "/settings", icon: "settings" },
];

export const metrics: Metric[] = [
  { label: "Budget Remaining", value: 184, unit: "₹", delta: "+12% vs last week", accent: "violet" },
  { label: "Calories Left", value: 620, unit: "kcal", delta: "82% of goal covered", accent: "cyan" },
  { label: "Protein Left", value: 42, unit: "g", delta: "2 low-cost options available", accent: "mint" },
  { label: "Water Left", value: 1.4, unit: "L", delta: "Hydration gap is moderate", accent: "amber" },
];

export const goals: Goal[] = [
  { label: "Calories", current: 1880, target: 2400, unit: "kcal", tone: "violet" },
  { label: "Protein", current: 118, target: 160, unit: "g", tone: "mint" },
  { label: "Carbs", current: 210, target: 280, unit: "g", tone: "cyan" },
  { label: "Fat", current: 58, target: 75, unit: "g", tone: "amber" },
  { label: "Fiber", current: 26, target: 35, unit: "g", tone: "violet" },
  { label: "Water", current: 2.1, target: 3, unit: "L", tone: "cyan" },
];

export const insights: Insight[] = [
  {
    title: "Your cheapest protein path is still open",
    description: "Greek yogurt, eggs, and lentils close your protein gap with the lowest cost per gram.",
    type: "success",
    label: "Optimization",
  },
  {
    title: "Lunch spend is above target",
    description: "Lunch is consuming 28% of the monthly budget while contributing less than 18% of the remaining nutrition gap.",
    type: "warning",
    label: "Budget pressure",
  },
  {
    title: "Hydration is the easiest win today",
    description: "Two water-rich meals will complete the hydration goal without increasing budget risk.",
    type: "info",
    label: "Quick win",
  },
];

export const recentMeals: Meal[] = [
  {
    id: "meal-1",
    name: "Protein Bowl with Rice and Chicken",
    mealType: "Lunch",
    calories: 640,
    protein: 49,
    carbs: 58,
    fat: 18,
    fiber: 7,
    water: 0.4,
    cost: 8,
    efficiency: 92,
    color: "from-violet-500/80 via-indigo-400/50 to-cyan-300/30",
    description: "High protein, high satiety, and efficient for the current budget.",
  },
  {
    id: "meal-2",
    name: "Greek Yogurt Berry Stack",
    mealType: "Breakfast",
    calories: 380,
    protein: 27,
    carbs: 31,
    fat: 11,
    fiber: 6,
    water: 0.2,
    cost: 4,
    efficiency: 96,
    color: "from-cyan-400/70 via-teal-300/40 to-violet-300/20",
    description: "Best-value protein boost for low spend and fast prep.",
  },
  {
    id: "meal-3",
    name: "Salmon Greens Plate",
    mealType: "Dinner",
    calories: 520,
    protein: 36,
    carbs: 22,
    fat: 29,
    fiber: 9,
    water: 0.3,
    cost: 14,
    efficiency: 81,
    color: "from-amber-400/70 via-orange-300/40 to-pink-400/20",
    description: "Premium nutrition density with a slightly higher budget footprint.",
  },
  {
    id: "meal-4",
    name: "Lentil Soup and Toast",
    mealType: "Snack",
    calories: 290,
    protein: 18,
    carbs: 41,
    fat: 5,
    fiber: 11,
    water: 0.5,
    cost: 3,
    efficiency: 98,
    color: "from-emerald-400/70 via-cyan-300/40 to-lime-300/20",
    description: "Extremely efficient for fiber, protein, and budget preservation.",
  },
];

export const weeklyChart: ChartPoint[] = [
  { label: "Mon", budget: 32, calories: 88, protein: 72, water: 74, efficiency: 81 },
  { label: "Tue", budget: 28, calories: 91, protein: 77, water: 78, efficiency: 84 },
  { label: "Wed", budget: 26, calories: 84, protein: 68, water: 71, efficiency: 79 },
  { label: "Thu", budget: 31, calories: 93, protein: 81, water: 83, efficiency: 88 },
  { label: "Fri", budget: 24, calories: 96, protein: 86, water: 82, efficiency: 91 },
  { label: "Sat", budget: 29, calories: 89, protein: 73, water: 76, efficiency: 85 },
  { label: "Sun", budget: 30, calories: 92, protein: 79, water: 80, efficiency: 89 },
];

export const monthlyChart: ChartPoint[] = [
  { label: "W1", budget: 78, calories: 86, protein: 74, water: 71, efficiency: 83 },
  { label: "W2", budget: 82, calories: 89, protein: 80, water: 74, efficiency: 86 },
  { label: "W3", budget: 76, calories: 91, protein: 82, water: 78, efficiency: 88 },
  { label: "W4", budget: 84, calories: 93, protein: 88, water: 81, efficiency: 92 },
];

export const yearlyChart: ChartPoint[] = [
  { label: "Jan", budget: 72, calories: 77, protein: 69, water: 66, efficiency: 75 },
  { label: "Feb", budget: 74, calories: 79, protein: 71, water: 68, efficiency: 77 },
  { label: "Mar", budget: 76, calories: 81, protein: 74, water: 70, efficiency: 79 },
  { label: "Apr", budget: 78, calories: 84, protein: 77, water: 73, efficiency: 82 },
  { label: "May", budget: 80, calories: 86, protein: 79, water: 74, efficiency: 84 },
  { label: "Jun", budget: 82, calories: 89, protein: 82, water: 77, efficiency: 87 },
  { label: "Jul", budget: 84, calories: 91, protein: 84, water: 79, efficiency: 89 },
  { label: "Aug", budget: 86, calories: 93, protein: 86, water: 81, efficiency: 91 },
  { label: "Sep", budget: 85, calories: 92, protein: 85, water: 80, efficiency: 90 },
  { label: "Oct", budget: 83, calories: 90, protein: 83, water: 78, efficiency: 88 },
  { label: "Nov", budget: 81, calories: 87, protein: 80, water: 76, efficiency: 86 },
  { label: "Dec", budget: 79, calories: 85, protein: 78, water: 74, efficiency: 84 },
];
