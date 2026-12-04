import type { ActivityType, MealType, NutritionTag } from "@/types/domain";

export type MealStyle = "nepali" | "everyday";

export interface PlannedMeal {
  mealType: MealType;
  label: string;
  dish: string;
  why: string;
  tags: NutritionTag[];
}

export interface DayMealPlan {
  dayIndex: number; // 0 = Sunday .. 6 = Saturday (matches Date.getDay())
  dayName: string;
  shortDay: string;
  meals: Record<MealStyle, PlannedMeal[]>;
}

export interface PlannedWorkout {
  dayIndex: number;
  dayName: string;
  shortDay: string;
  title: string;
  focus: string;
  durationMinutes: number;
  activityType: ActivityType;
  intensity: "gentle" | "moderate" | "vigorous";
  moves: string[];
  gentleSwap: {
    title: string;
    durationMinutes: number;
    activityType: ActivityType;
    moves: string[];
  };
}

export const PCOS_PLATE_PILLARS = [
  {
    portion: "1/2 plate",
    label: "Non-starchy veggies",
    examples: "Saag, broccoli, cauliflower, cucumber, okra, cabbage, greens",
  },
  {
    portion: "1/4 plate",
    label: "Protein first",
    examples: "Eggs, dal, paneer, tofu, chicken, fish, Greek yogurt, chana",
  },
  {
    portion: "1/4 plate",
    label: "Slow carbs + healthy fat",
    examples: "Brown/red rice, roti, oats, quinoa + nuts, seeds, mustard/olive oil",
  },
] as const;

export const WEEKLY_MEAL_PLAN: DayMealPlan[] = [
  {
    dayIndex: 0,
    dayName: "Sunday",
    shortDay: "Sun",
    meals: {
      nepali: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "2-egg vegetable omelette + 1 multigrain roti + warm ginger/spearmint tea",
          why: "Calm, nourishing start to the week",
          tags: ["protein", "fruits_veg", "whole_grains"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Traditional thali: dal + ½ bowl rice + greens + grilled chicken/paneer + salad",
          why: "Balanced proportions let you enjoy everyday home food",
          tags: ["protein", "fibre", "fruits_veg", "whole_grains"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Sprouted moong chaat with onion, tomato, lemon & coriander",
          why: "Fresh, tangy & packed with plant protein",
          tags: ["protein", "fibre", "fruits_veg"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Light dal-vegetable soup + sautéed paneer/tofu cubes",
          why: "Gentle, easy-to-digest evening protein",
          tags: ["protein", "fruits_veg", "fibre"],
        },
      ],
      everyday: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Cottage cheese or Greek yogurt pancakes (oats + egg) topped with berries",
          why: "High protein & low GI start to the week",
          tags: ["protein", "whole_grains", "fruits_veg"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Roast chicken or lentil harvest bowl with roasted veggies & tahini drizzle",
          why: "Great base for prepping extra veggies for the week",
          tags: ["protein", "fruits_veg", "healthy_fats"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Pear or berries with a small handful of walnuts",
          why: "Antioxidants + omega-3s",
          tags: ["fruits_veg", "healthy_fats", "fibre"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Warm miso or vegetable-chicken broth soup with tofu & leafy greens",
          why: "Light, hydrating & sleep-friendly",
          tags: ["protein", "fruits_veg"],
        },
      ],
    },
  },
  {
    dayIndex: 1,
    dayName: "Monday",
    shortDay: "Mon",
    meals: {
      nepali: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "2 boiled or masala eggs + 1 whole-wheat roti + sautéed saag",
          why: "Protein + greens steady morning blood sugar",
          tags: ["protein", "fibre", "fruits_veg"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Dal + ½ bowl brown/red rice + mixed tarkari + cucumber salad + curd",
          why: "Fibre-rich dal slows glucose rise",
          tags: ["protein", "fibre", "whole_grains", "fruits_veg"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Roasted chana (chickpeas) + a handful of walnuts or almonds",
          why: "Crunchy protein + healthy fats curb afternoon cravings",
          tags: ["protein", "healthy_fats", "fibre"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Grilled paneer or chicken + stir-fried broccoli, beans & carrots + 1 roti",
          why: "Lighter evening carbs support overnight insulin sensitivity",
          tags: ["protein", "fruits_veg", "fibre"],
        },
      ],
      everyday: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Rolled oats cooked with chia seeds, Greek yogurt, walnuts & berries",
          why: "Slow carbs paired with protein and omega-3s",
          tags: ["protein", "fibre", "whole_grains", "healthy_fats"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Chicken or chickpea bowl with quinoa, leafy greens, cucumber & olive oil",
          why: "Balanced plate prevents afternoon energy crash",
          tags: ["protein", "fibre", "whole_grains", "healthy_fats"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Apple slices with 1–2 tbsp unsweetened peanut or almond butter",
          why: "Fruit paired with fat & protein keeps sugar steady",
          tags: ["fruits_veg", "healthy_fats", "fibre"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Baked salmon or tofu + roasted zucchini, broccoli & small sweet potato",
          why: "Anti-inflammatory omega-3s + high fibre",
          tags: ["protein", "fruits_veg", "healthy_fats"],
        },
      ],
    },
  },
  {
    dayIndex: 2,
    dayName: "Tuesday",
    shortDay: "Tue",
    meals: {
      nepali: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Moong dal chilla (lentil pancake) with mint chutney + plain curd",
          why: "High plant protein, zero refined flour",
          tags: ["protein", "fibre"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Rajma or black-eyed pea curry + 2 small rotis + radish/carrot salad",
          why: "Legumes improve insulin response",
          tags: ["protein", "fibre", "whole_grains", "fruits_veg"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Guava or apple + 1 tbsp pumpkin & flax seeds",
          why: "Low-GI fruit + hormone-supportive seeds",
          tags: ["fruits_veg", "healthy_fats", "fibre"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Vegetable & tofu/egg soup + sautéed greens with garlic",
          why: "Warm, light, easy on digestion before sleep",
          tags: ["protein", "fruits_veg", "fibre"],
        },
      ],
      everyday: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "2-egg spinach & mushroom omelette + 1 slice whole-grain toast",
          why: "Savoury high-protein start reduces cravings all day",
          tags: ["protein", "fruits_veg", "whole_grains"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Lentil & vegetable soup + side salad with avocado & seeds",
          why: "High fibre + healthy fats for sustained fullness",
          tags: ["protein", "fibre", "fruits_veg", "healthy_fats"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Plain Greek yogurt with cinnamon & a few almonds",
          why: "Probiotics + protein without added sugar",
          tags: ["protein", "healthy_fats"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Stir-fried chicken or tempeh with bell peppers, snap peas & ½ cup brown rice",
          why: "Colourful anti-inflammatory veggies + lean protein",
          tags: ["protein", "fruits_veg", "whole_grains"],
        },
      ],
    },
  },
  {
    dayIndex: 3,
    dayName: "Wednesday",
    shortDay: "Wed",
    meals: {
      nepali: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Oats porridge with milk/curd, chia seeds, cinnamon & chopped almonds",
          why: "Soluble fibre helps lower insulin spikes",
          tags: ["whole_grains", "fibre", "healthy_fats"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Kwati (mixed sprouted beans) + ½ bowl brown rice + rayo ko saag",
          why: "Sprouted beans pack protein, iron & fibre",
          tags: ["protein", "fibre", "whole_grains", "fruits_veg"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "1 boiled egg or small bowl of spiced bhatmas (roasted soybeans)",
          why: "Simple, filling protein boost",
          tags: ["protein", "fibre"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Palak paneer or palak tofu + 1 multigrain roti + cucumber slices",
          why: "Iron-rich greens + steady evening protein",
          tags: ["protein", "fruits_veg", "whole_grains"],
        },
      ],
      everyday: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Greek yogurt bowl with berries, ground flaxseed & pumpkin seeds",
          why: "Quick 2-minute high-protein breakfast",
          tags: ["protein", "fruits_veg", "healthy_fats"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Whole-wheat wrap with grilled chicken or hummus, greens & grated carrot",
          why: "Easy balanced lunch on busy days",
          tags: ["protein", "fruits_veg", "whole_grains"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Carrot & cucumber sticks with 2–3 tbsp hummus",
          why: "Hydrating crunch + plant protein",
          tags: ["fruits_veg", "protein", "fibre"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Herb-baked fish or black beans + roasted cauliflower & mixed greens",
          why: "High fibre + omega-3s support hormonal balance",
          tags: ["protein", "fruits_veg", "healthy_fats"],
        },
      ],
    },
  },
  {
    dayIndex: 4,
    dayName: "Thursday",
    shortDay: "Thu",
    meals: {
      nepali: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Besan (chickpea flour) chilla stuffed with grated paneer & coriander",
          why: "Low-GI chickpea flour keeps energy even",
          tags: ["protein", "fibre", "fruits_veg"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Chicken or soy chunk curry (light oil) + 2 rotis + cabbage-carrot salad",
          why: "Solid protein + crunchy fibre",
          tags: ["protein", "fruits_veg", "whole_grains"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Unsweetened lassi or dahi with roasted cumin & a few soaked almonds",
          why: "Gut-friendly, cooling & steadying",
          tags: ["protein", "healthy_fats"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Moong dal khichdi loaded with veggies + spoon of ghee + plain curd",
          why: "Comforting, gentle, and balanced",
          tags: ["protein", "fibre", "fruits_veg", "healthy_fats"],
        },
      ],
      everyday: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Avocado & 2 poached eggs on 1 slice seeded whole-grain toast",
          why: "Healthy fats + protein keep you full for hours",
          tags: ["protein", "healthy_fats", "whole_grains"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Tuna or white-bean salad with olive oil, tomatoes, greens & olives",
          why: "Mediterranean pattern recommended for PCOS",
          tags: ["protein", "fruits_veg", "healthy_fats"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Handful of mixed nuts + 1 small orange or pear",
          why: "Balanced portable snack",
          tags: ["fruits_veg", "healthy_fats", "fibre"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Turkey or lentil bolognese over zucchini ribbons & ½ cup whole-wheat pasta",
          why: "Comfort food with extra veggies and protein",
          tags: ["protein", "fruits_veg", "whole_grains"],
        },
      ],
    },
  },
  {
    dayIndex: 5,
    dayName: "Friday",
    shortDay: "Fri",
    meals: {
      nepali: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Vegetable poha or beaten-rice upma with roasted peanuts & 1 boiled egg",
          why: "Peanuts + egg balance the carbs",
          tags: ["protein", "healthy_fats", "fruits_veg"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Chana masala + ½ bowl red rice + bhindi (okra) or cauliflower tarkari",
          why: "Chickpeas & okra are top fibre foods for blood sugar",
          tags: ["protein", "fibre", "fruits_veg", "whole_grains"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Green tea or spearmint tea + roasted makhana (fox nuts) or seeds",
          why: "Spearmint tea is gently soothing for PCOS symptoms",
          tags: ["fibre", "healthy_fats"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Egg bhurji or tofu scramble with onions, tomatoes & spinach + 1 roti",
          why: "Fast 10-minute high-protein dinner",
          tags: ["protein", "fruits_veg", "whole_grains"],
        },
      ],
      everyday: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Berry-spinach smoothie with Greek yogurt or protein powder, flax & chia",
          why: "Blended fibre + protein without sugary juices",
          tags: ["protein", "fruits_veg", "fibre", "healthy_fats"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Mediterranean bowl: falafel or grilled chicken, cucumber, tomatoes & tahini",
          why: "Anti-inflammatory fats + high fibre",
          tags: ["protein", "fruits_veg", "healthy_fats"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Edamame or roasted chickpeas with sea salt",
          why: "High-protein crunchy snack",
          tags: ["protein", "fibre"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Sheet-pan chicken or tofu with Brussels sprouts, carrots & olive oil",
          why: "Zero-fuss anti-inflammatory dinner",
          tags: ["protein", "fruits_veg", "healthy_fats"],
        },
      ],
    },
  },
  {
    dayIndex: 6,
    dayName: "Saturday",
    shortDay: "Sat",
    meals: {
      nepali: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Buckwheat (phapar) roti or oats chilla + paneer bhurji + tomato achar",
          why: "Buckwheat is naturally low-GI and nutrient-dense",
          tags: ["protein", "whole_grains", "fibre"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Fish curry or masoor dal + ½ bowl brown rice + sautéed bitter gourd or greens",
          why: "Omega-3s + greens support metabolic health",
          tags: ["protein", "fruits_veg", "whole_grains", "healthy_fats"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "Fresh seasonal fruit bowl + 2 tbsp plain yogurt & chia seeds",
          why: "Sweet, fresh & blood-sugar friendly",
          tags: ["fruits_veg", "protein", "healthy_fats"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Steamed veggie & chicken/paneer momos (5–6) + big bowl of clear veggie soup",
          why: "Enjoy favourites by pairing with fibre-rich soup",
          tags: ["protein", "fruits_veg"],
        },
      ],
      everyday: [
        {
          mealType: "breakfast",
          label: "Breakfast",
          dish: "Shakshuka (eggs poached in spiced tomato-pepper sauce) + 1 whole-grain toast",
          why: "Warm weekend brunch rich in protein & lycopene",
          tags: ["protein", "fruits_veg", "whole_grains"],
        },
        {
          mealType: "lunch",
          label: "Lunch",
          dish: "Grilled salmon or halloumi salad with quinoa, walnuts & lemon dressing",
          why: "Omega-3s + slow carbs for steady weekend energy",
          tags: ["protein", "fruits_veg", "whole_grains", "healthy_fats"],
        },
        {
          mealType: "snack",
          label: "Snack",
          dish: "2 squares dark chocolate (70%+) + a handful of almonds",
          why: "Magnesium-rich treat that doesn't spike insulin",
          tags: ["healthy_fats", "fibre"],
        },
        {
          mealType: "dinner",
          label: "Dinner",
          dish: "Homemade burrito bowl: black beans, chicken/tofu, salsa, greens & avocado",
          why: "High fibre + satisfying flavours",
          tags: ["protein", "fruits_veg", "fibre", "healthy_fats"],
        },
      ],
    },
  },
];

export const WEEKLY_WORKOUT_PLAN: PlannedWorkout[] = [
  {
    dayIndex: 0,
    dayName: "Sunday",
    shortDay: "Sun",
    title: "Full-Body Home Strength",
    focus: "Builds muscle to improve insulin sensitivity",
    durationMinutes: 25,
    activityType: "strength_training",
    intensity: "moderate",
    moves: [
      "Warm-up: 3 min marching in place + arm circles",
      "Bodyweight squats — 3 sets × 12 reps",
      "Wall or incline push-ups — 3 sets × 10 reps",
      "Glute bridges — 3 sets × 12 reps",
      "Dead bug or bird-dog core — 2 sets × 10 each side",
    ],
    gentleSwap: {
      title: "Gentle Stretch & Breathwork",
      durationMinutes: 15,
      activityType: "stretching",
      moves: [
        "Cat-cow spine flow — 2 min",
        "Child's pose with deep belly breaths — 2 min",
        "Seated hamstring & hip-opener stretch — 5 min",
        "Supine knee-to-chest & gentle twist — 5 min",
      ],
    },
  },
  {
    dayIndex: 1,
    dayName: "Monday",
    shortDay: "Mon",
    title: "Brisk Walk (Ideally After a Meal)",
    focus: "Low-cortisol cardio that lowers post-meal blood sugar",
    durationMinutes: 30,
    activityType: "walking",
    intensity: "moderate",
    moves: [
      "5 min easy warm-up walk",
      "20 min steady brisk pace (you can still hold a conversation)",
      "5 min easy cool-down + calf stretch",
    ],
    gentleSwap: {
      title: "Easy 15-Min Post-Meal Stroll",
      durationMinutes: 15,
      activityType: "walking",
      moves: [
        "15 min relaxed walk indoors or outdoors after lunch or dinner",
        "Keep shoulders relaxed and breathing steady",
      ],
    },
  },
  {
    dayIndex: 2,
    dayName: "Tuesday",
    shortDay: "Tue",
    title: "PCOS-Friendly Yoga & Core Flow",
    focus: "Lowers stress hormones (cortisol) & eases pelvic tension",
    durationMinutes: 20,
    activityType: "yoga",
    intensity: "gentle",
    moves: [
      "Cat-cow + gentle sun salutations — 5 min",
      "Butterfly pose (Baddha Konasana) & low lunges — 5 min",
      "Bridge pose + gentle boat pose — 5 min",
      "Legs-up-the-wall relaxation — 5 min",
    ],
    gentleSwap: {
      title: "Restorative Floor Yoga",
      durationMinutes: 15,
      activityType: "yoga",
      moves: [
        "Supine butterfly pose (pillows under knees) — 4 min",
        "Child's pose & gentle side stretches — 5 min",
        "Legs-up-the-wall breathing — 5 min",
      ],
    },
  },
  {
    dayIndex: 3,
    dayName: "Wednesday",
    shortDay: "Wed",
    title: "Lower-Body & Core Strength",
    focus: "Large leg muscles are the #1 glucose sponge in the body",
    durationMinutes: 25,
    activityType: "strength_training",
    intensity: "moderate",
    moves: [
      "Warm-up: 3 min hip circles + gentle squats",
      "Reverse lunges (hold a chair if needed) — 3 sets × 10 each leg",
      "Glute bridge hold (2 sec at top) — 3 sets × 12 reps",
      "Standing calf raises — 3 sets × 15 reps",
      "Side-lying leg lifts — 2 sets × 12 each side",
    ],
    gentleSwap: {
      title: "Gentle Hip & Back Mobility",
      durationMinutes: 15,
      activityType: "stretching",
      moves: [
        "Pelvic tilts lying on your back — 2 min",
        "Figure-4 glute stretch — 4 min",
        "Gentle seated twists & shoulder rolls — 5 min",
        "Slow deep breathing — 4 min",
      ],
    },
  },
  {
    dayIndex: 4,
    dayName: "Thursday",
    shortDay: "Thu",
    title: "Brisk Walk or Fun Dance Cardio",
    focus: "Heart health & mood boost without exhausting HIIT",
    durationMinutes: 30,
    activityType: "walking",
    intensity: "moderate",
    moves: [
      "30 min outdoor walk, indoor walking video, or dancing to favourite songs",
      "Aim for light sweat and energized mood—stop before feeling drained",
    ],
    gentleSwap: {
      title: "Light Indoor Walk",
      durationMinutes: 15,
      activityType: "walking",
      moves: [
        "15 min easy-paced walk around home or neighbourhood",
        "Focus on fresh air and unwinding",
      ],
    },
  },
  {
    dayIndex: 5,
    dayName: "Friday",
    shortDay: "Fri",
    title: "Upper-Body & Posture Strength",
    focus: "Balanced strength using bodyweight or water bottles",
    durationMinutes: 20,
    activityType: "strength_training",
    intensity: "moderate",
    moves: [
      "Warm-up: 3 min shoulder rolls + torso twists",
      "Incline or knee push-ups — 3 sets × 10 reps",
      "Bent-over rows (water bottles or dumbbells) — 3 sets × 12 reps",
      "Overhead shoulder press — 3 sets × 10 reps",
      "Forearm or knee plank — 3 holds × 20–30 sec",
    ],
    gentleSwap: {
      title: "Neck, Shoulder & Chest Release",
      durationMinutes: 12,
      activityType: "stretching",
      moves: [
        "Slow neck & shoulder rolls — 3 min",
        "Doorway chest stretch — 3 min",
        "Thread-the-needle upper-back stretch — 6 min",
      ],
    },
  },
  {
    dayIndex: 6,
    dayName: "Saturday",
    shortDay: "Sat",
    title: "Active Rest & Gentle Stretch",
    focus: "Saturday recovery—when muscles and hormones actually reset",
    durationMinutes: 15,
    activityType: "stretching",
    intensity: "gentle",
    moves: [
      "10–15 min gentle full-body stretch or leisurely walk",
      "Zero pressure—full Saturday rest is part of the plan",
    ],
    gentleSwap: {
      title: "Full Rest Day",
      durationMinutes: 10,
      activityType: "stretching",
      moves: [
        "5–10 min relaxed breathing or warm tea—rest counts",
      ],
    },
  },
];
