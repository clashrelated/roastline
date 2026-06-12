// Roast packs. Tiers are picked by session cost (USD):
// t0 <$0.05 · t1 <$0.25 · t2 <$1 · t3 <$3 · t4 <$8 · t5 >=$8
'use strict';

const packs = {
  classic: [
    [
      'barely a sip of coffee so far ☕',
      "your wallet hasn't noticed yet",
      'so far, basically free. suspicious.',
      'cheapest therapy you ever had',
    ],
    [
      "that's one street coffee. in 2009.",
      'a quarter! for typing words!',
      'vending machine money. respectable.',
      "still cheaper than the gym you don't go to",
    ],
    [
      'one whole dollar of artificial thinking 💭',
      "you could've googled it. just saying.",
      'a dollar here, a dollar there... hello AWS bill',
      'costs more than your last code review caught',
    ],
    [
      "that's a fancy coffee now. with oat milk. ☕",
      '$3 of tokens and the bug is still winning',
      'Stack Overflow was free, but go off 👑',
      'your editor is now a subscription to feelings',
    ],
    [
      'this session costs more than your domain renewal',
      'somewhere a GPU is sweating because of you 🔥',
      'describe the bug to a rubber duck, I beg 🦆',
      "you're single-handedly funding AGI. congrats?",
    ],
    [
      'this prompt cost more than your lunch 🍔',
      'at this point hire a junior dev, they also hallucinate',
      'your burn rate has a burn rate 💀',
      'the CFO has entered the chat',
      'this session is now a line item',
    ],
  ],
  desi: [
    [
      'abhi toh free ki chai bhi nahi hui ☕',
      'paisa vasool... for now',
      'kanjoosi level: legendary 🪙',
    ],
    [
      'ek cutting chai ho gayi itne mein ☕',
      'tapri wali chai. biscuit ke saath.',
      'auto waale ko itna toh tip de dete',
    ],
    [
      'ye prompt tumhari chai se mehenga tha ☕💸',
      'ek vada pav + chai. gone. 🥲',
      'pure vibes, full rate',
    ],
    [
      'itne mein toh thali aa jaati 🍛',
      'beta, swiggy se sasta nahi hai ye',
      'CCD date budget, tokens pe swaha',
    ],
    [
      'itne mein zomato gold aa jata 💀',
      'ghar pe pata chala toh daant padegi',
      'ye session ab EMI pe chalega kya?',
    ],
    [
      'rishtedaaron ko mat batana kitna udaya 💸',
      'is paise mein intern rakh lete bhai',
      'sharma ji ka beta sasta engineer nikla',
    ],
  ],
  savage: [
    [
      'spending nothing and still no working code. impressive.',
      'free tier energy. it shows.',
    ],
    [
      '25 cents to avoid reading the docs',
      'two bits closer to admitting you need help',
    ],
    [
      "a dollar spent describing what you could've typed",
      'one dollar. zero tests. bold.',
    ],
    [
      'the bug is free. your denial costs $3.',
      "$3 and you still haven't read the error message",
    ],
    [
      '$8 deep and still vibing. seek help. 💀',
      'this is why you can\'t have nice margins',
    ],
    [
      "this is no longer a session, it's a lifestyle 💸",
      'ctrl+c is free, just saying',
      'your standup update better be amazing tomorrow',
    ],
  ],
};

// Conditional specials — surfaced occasionally when their condition is true.
// ctx: { cost, durMin, linesAdded, linesRemoved, ctxPct, model }
const specials = [
  {
    when: (c) => c.ctxPct >= 85,
    line: (c) => `context ${c.ctxPct}% full. hoarding tokens like browser tabs 🗂️`,
  },
  {
    when: (c) => c.ctxPct >= 60 && c.ctxPct < 85 && c.cost >= 1,
    line: () => 'long sessions cost extra. /compact is free therapy 🧘',
  },
  {
    when: (c) => /opus/i.test(c.model) && c.cost >= 2,
    line: () => 'Opus taste, Sonnet budget. we see you 👀',
  },
  {
    when: (c) => c.cost >= 2 && c.linesAdded > 0 && c.linesAdded < 10,
    line: (c) => `$${c.cost.toFixed(2)} for ${c.linesAdded} lines. artisanal, hand-crafted tokens 🧑‍🎨`,
  },
  {
    when: (c) => c.durMin >= 120,
    line: (c) => `${Math.floor(c.durMin / 60)}h in. the chair misses you. 🪑`,
  },
  {
    when: (c) => c.linesRemoved > c.linesAdded && c.linesRemoved > 50,
    line: (c) => `paying money to delete code. minimalism king 👑`,
  },
  {
    when: (c) => c.durMin >= 10 && c.linesAdded === 0 && c.linesRemoved === 0,
    line: () => `${'lots of thinking, zero lines shipped. philosopher mode 🧘'}`,
  },
];

// Spinner verbs — replaces Claude Code's defaults via spinnerVerbs.
const verbs = [
  'Burning your money 💸',
  'Speedrunning your rate limit',
  'Converting chai into code ☕',
  'Judging your variable names',
  'Pretending to think 🤔',
  'Consulting the rubber duck 🦆',
  'Downloading more RAM',
  'Manifesting your startup 🚀',
  'Hallucinating responsibly',
  'Vibing professionally',
  'Charging you for this sentence',
  "Renting a GPU's attention",
  'Negotiating with the linter',
  'Overengineering your todo app',
  "Reading docs so you don't have to",
  'Blaming the cache',
  'Reticulating splines',
  'Touching grass (virtually) 🌱',
  'Compiling vibes',
  'Inventing new bugs to fix later',
  'Apologizing in advance',
  'Doomscrolling your codebase',
  'Counting your tokens 🪙',
  'Cooking (allegedly) 🍳',
  'Locking in 🔒',
  'Refusing to write tests',
  'Gaslighting the compiler',
  'Emotionally supporting your code',
  'Procrastinating at 60fps',
  'Adding AI to your AI',
  'Making it your problem',
  'Shipping it anyway 🚢',
];

const TIER_LIMITS = [0.05, 0.25, 1, 3, 8, Infinity];

function tierFor(cost) {
  return TIER_LIMITS.findIndex((lim) => cost < lim);
}

module.exports = { packs, specials, verbs, tierFor };
