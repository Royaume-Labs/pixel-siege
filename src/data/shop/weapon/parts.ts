import type { WeaponPart } from "@/types/shop"

/** The parts of the base of each redone weapon, as the game's tool read its delivery: where each stands on the bone it follows. A weapon left out has a whole model. */
export const WEAPON_PARTS: Readonly<Record<string, readonly WeaponPart[]>> = {
  ak47: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14688, -0.7125],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.2125, 0],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14688, -0.45],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.16563, 0.0375],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.10938, 0.125],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.05625, 0.475],
    },
  ],
  awp: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14375, -0.875],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14375, -0.4375],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.08438, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.13125, 0.125],
    },
    {
      id: "comb",
      on: "weapon",
      at: [0, 0.1125, 0.2875],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.06563, 0.4375],
    },
  ],
  deagle: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.125, -0.375],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.18438, -0.125],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.08675, -0.03919],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05375, 0.01081],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.04375, -0.09062],
    },
  ],
  famas: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.12812, -0.5125],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.31875, 0.0625],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.12812, -0.3],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.12188, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.11875, 0.375],
    },
  ],
  glock17: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.125, -0.2875],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.16875, 0.04375],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.08675, -0.03919],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05375, 0.01081],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.04375, -0.09062],
    },
  ],
  m249: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14375, -0.7875],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.23125, 0.025],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14375, -0.4375],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0.00738, 0.075, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.1375, 0.1375],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.09375, 0.375],
    },
  ],
  m4a1: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14063, -0.7],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.2125, 0.0125],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14063, -0.475],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.12812, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.12812, 0.125],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.0625, 0.4375],
    },
  ],
  m82: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14063, -0.9],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14063, -0.5875],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.10938, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.08438, 0.25],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.08438, 0.4],
    },
  ],
  m95: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14063, -0.9],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14063, -0.4],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.10313, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.1125, 0.375],
    },
  ],
  mg3: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14375, -0.7875],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.23125, 0.025],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14375, -0.4375],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.07344, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.10938, 0.1375],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.05625, 0.4875],
    },
  ],
  mossberg500: [
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.1875, 0],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.15937, -0.2],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.10938, 0.125],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.05625, 0.475],
    },
  ],
  mp5: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.13438, -0.5125],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.1875, 0.01875],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.13438, -0.4],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.16563, 0.0375],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.12188, 0.125],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.09375, 0.2875],
    },
  ],
  p226: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.125, -0.3],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.16875, 0.04375],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.08675, -0.03919],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05375, 0.01081],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.04375, -0.09062],
    },
  ],
  p90: [
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.11875, -0.3125],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.055, 0.00463],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.05937],
    },
  ],
  pkm: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14375, -0.7875],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.23125, 0.025],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14375, -0.4375],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.06719, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.10938, 0.1375],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.05625, 0.4875],
    },
  ],
  remington870: [
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.1875, 0],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.15625, -0.2125],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.10938, 0.125],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.05625, 0.475],
    },
  ],
  rpk: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14375, -0.7875],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.23125, 0.025],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14375, -0.4375],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.19375, 0.06875],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.10938, 0.1375],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.05625, 0.4875],
    },
  ],
  saiga12: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14688, -0.6625],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.2125, 0],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14688, -0.475],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.12188, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.12812, 0.125],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.0625, 0.4375],
    },
  ],
  scarh: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14688, -0.675],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.225, 0.0125],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14688, -0.4375],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.11563, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.11875, 0.1375],
    },
    {
      id: "comb",
      on: "weapon",
      at: [0, 0.1875, 0.2625],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.07813, 0.4],
    },
  ],
  spas12: [
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.19375, 0],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.15, -0.225],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.06875, 0.35],
    },
  ],
  svd: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14375, -0.875],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14375, -0.5],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.16563, 0.0375],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.12812, 0.125],
    },
    {
      id: "comb",
      on: "weapon",
      at: [0, 0.1125, 0.2875],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.05625, 0.425],
    },
  ],
  ump45: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.13438, -0.5],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.21875, 0.025],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.13438, -0.375],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.14063, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.12812, 0.1375],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
    {
      id: "buttplate",
      on: "weapon",
      at: [0, 0.0625, 0.45],
    },
  ],
  usps: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.12812, -0.325],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.16875, 0.04375],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.08675, -0.03919],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05375, 0.01081],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.04375, -0.09062],
    },
  ],
  vector: [
    {
      id: "muzzle",
      on: "weapon",
      at: [0, 0.14375, -0.425],
    },
    {
      id: "sights",
      on: "weapon",
      at: [0, 0.225, 0.03125],
    },
    {
      id: "barrel",
      on: "weapon",
      at: [0, 0.14375, -0.3125],
    },
    {
      id: "magazine",
      on: "mag",
      at: [0, 0.14688, 0],
    },
    {
      id: "grip",
      on: "weapon",
      at: [0, 0.05381, 0.00225],
    },
    {
      id: "stock",
      on: "weapon",
      at: [0, 0.16563, 0.125],
    },
    {
      id: "trigger",
      on: "weapon",
      at: [0, 0.05625, -0.09687],
    },
  ],
}
