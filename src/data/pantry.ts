import { asset } from '../lib/asset';
export interface FoodItem {
  id: string;
  name: string;
  hkdValue: number;
  fattening: number; // Hidden internal bloat delta (negative = weight loss!)
  isWeight?: boolean;
  imageUrl?: string;
  svgKind?: 'rice' | 'hotdog' | 'eggtart' | 'pineapplebun' | 'siumai' | 'pizza' | 'weights';
  sourceType: 'curated' | 'web-vision' | 'uploaded' | 'special';
  visionNote: string;
  sourceUrl?: string;
}

export const GYM_WEIGHTS_ITEM: FoodItem = {
  id: 'gym-weights',
  name: 'Workout Weights',
  hkdValue: 0,
  fattening: -24,
  isWeight: true,
  svgKind: 'weights',
  sourceType: 'special',
  visionNote: 'Lifting dumbbells burns off tummy bloat so Mr. Dane can eat more!',
};

export const INITIAL_PANTRY: FoodItem[] = [
  {
    id: 'char-siu-rice',
    name: 'Char Siu Rice',
    hkdValue: 58,
    fattening: 10,
    imageUrl: asset('/src/assets/images/food_char_siu_rice_1796709978368.jpg'),
    sourceType: 'curated',
    visionNote: 'Glazed BBQ pork over steamed jasmine rice and choy sum.',
  },
  {
    id: 'peppersauce-steak',
    name: 'Peppersauce Steak',
    hkdValue: 680,
    fattening: 9,
    imageUrl: asset('/src/assets/images/food_peppersauce_steak_1796709976975.jpg'),
    sourceType: 'curated',
    visionNote: 'Sizzling seared ribeye in black pepper sauce.',
  },
  {
    id: 'bowl-of-butter',
    name: 'Bowl of Butter',
    hkdValue: 18,
    fattening: 32,
    imageUrl: asset('/src/assets/images/food_bowl_of_butter_1796709978601.jpg'),
    sourceType: 'curated',
    visionNote: 'Blocks and curls of pure rich dairy butter.',
  },
  {
    id: 'whale-blubber',
    name: 'Whale Blubber',
    hkdValue: 110,
    fattening: 35,
    imageUrl: asset('/src/assets/images/food_whale_blubber_1796709979691.jpg'),
    sourceType: 'curated',
    visionNote: 'Traditional Arctic muktuk cubes served on slate.',
  },
  {
    id: 'double-burger',
    name: 'Double Cheeseburger',
    hkdValue: 200,
    fattening: 18,
    imageUrl: asset('/src/assets/images/food_double_burger_1796709980129.jpg'),
    sourceType: 'curated',
    visionNote: 'Double beef patties stacked with melted cheddar.',
  },
  {
    id: 'giant-cake',
    name: 'Giant Celebration Cake',
    hkdValue: 1450,
    fattening: 25,
    imageUrl: asset('/src/assets/images/food_giant_cake_1796709981290.jpg'),
    sourceType: 'curated',
    visionNote: 'Triple-tier chocolate ganache cake with strawberries.',
  },
  {
    id: 'plain-rice',
    name: 'Steamed White Rice',
    hkdValue: 22,
    fattening: 6,
    svgKind: 'rice',
    sourceType: 'curated',
    visionNote: 'Classic diner bowl of warm fluffy rice.',
  },
  {
    id: 'classic-hotdog',
    name: 'Street Hot Dog',
    hkdValue: 45,
    fattening: 15,
    svgKind: 'hotdog',
    sourceType: 'curated',
    visionNote: 'Grilled sausage in a toasted bun with mustard.',
  },
  {
    id: 'pineapple-bun',
    name: 'Butter Pineapple Bun',
    hkdValue: 32,
    fattening: 22,
    svgKind: 'pineapplebun',
    sourceType: 'curated',
    visionNote: 'Crispy Bo Lo Yau stuffed with a thick slab of cold butter.',
  },
  {
    id: 'siu-mai-basket',
    name: 'Truffle Siu Mai',
    hkdValue: 320,
    fattening: 11,
    svgKind: 'siumai',
    sourceType: 'curated',
    visionNote: 'Steamed pork & prawn dumplings crowned with black truffle.',
  },
  {
    id: 'hk-egg-tart',
    name: 'Crispy Egg Tart',
    hkdValue: 28,
    fattening: 14,
    svgKind: 'eggtart',
    sourceType: 'curated',
    visionNote: 'Warm flaky pastry shell with silky baked custard.',
  },
  {
    id: 'cheese-pizza',
    name: 'Quad Cheese Slice',
    hkdValue: 140,
    fattening: 24,
    svgKind: 'pizza',
    sourceType: 'curated',
    visionNote: 'Gooey melted mozzarella and cheddar slice.',
  },
];

