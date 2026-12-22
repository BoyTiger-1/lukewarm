// When will a fridge-cold drink be warm enough, and what gets it there faster? Plain heat balance.
export interface Vessel { id: string; name: string; ml: number; areaPerMl: number; u: number } // u: overall W/m2K to still air
export const VESSELS: Vessel[] = [
  { id: 'glass', name: 'Glass', ml: 250, areaPerMl: 1.05e-4, u: 9.5 },
  { id: 'mug', name: 'Mug', ml: 300, areaPerMl: .95e-4, u: 8.5 },
  { id: 'bottle', name: 'Plastic bottle', ml: 500, areaPerMl: .82e-4, u: 8.5 },
  { id: 'can', name: 'Can', ml: 330, areaPerMl: .88e-4, u: 9.5 },
  { id: 'carton', name: 'Small carton', ml: 200, areaPerMl: 1.1e-4, u: 7.5 },
]
export const C_WATER = 4.18
export const rate = (v: Vessel, ml: number): number => v.u * v.areaPerMl * ml ** (2 / 3) * v.ml ** (1 / 3) / (ml * C_WATER) // 1/s; area scales with volume^2/3
export const drinkAt = (v: Vessel, ml: number, start: number, room: number, min: number): number => room + (start - room) * Math.exp(-rate(v, ml) * min * 60)
export function minutesTo(v: Vessel, ml: number, start: number, room: number, target: number): number {
  if (start >= target) return 0; if (target >= room - .2) return Infinity
  return Math.log((room - start) / (room - target)) / rate(v, ml) / 60
}
/** Hot water (at hot C) to add to `ml` of drink to reach the target. */
export const hotWaterMl = (ml: number, start: number, target: number, hot: number): number => start >= target ? 0 : ml * (target - start) / (hot - target)
export const microwaveSeconds = (ml: number, start: number, target: number, watts: number): number => start >= target ? 0 : ml * C_WATER * (target - start) / (watts * .8)
