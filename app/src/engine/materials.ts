// Thermal properties. k: W/mK, rc: volumetric heat capacity J/m3K.
// The first four are the measured blocks in Geng et al. 2006, Table 1.
// The rest are handbook-range values for everyday materials (rounded).
export interface Material { id: string; name: string; k: number; rc: number; note?: string }
export const MATERIALS: Material[] = [
  { id: 'aluminium', name: 'Aluminium', k: 180, rc: 2.493e6 },
  { id: 'steel', name: 'Stainless steel', k: 14.8, rc: 3.565e6 },
  { id: 'nylon', name: 'Hard plastic', k: 0.34, rc: 1.776e6, note: 'nylon-6' },
  { id: 'wood', name: 'Wood', k: 0.22, rc: 1.232e6 },
  { id: 'brass', name: 'Brass', k: 115, rc: 3.2e6 },
  { id: 'iron', name: 'Painted steel or iron', k: 50, rc: 3.6e6 },
  { id: 'glass', name: 'Glass', k: 1.0, rc: 2.1e6 },
  { id: 'ceramic', name: 'Ceramic or tile', k: 1.5, rc: 2.0e6 },
  { id: 'stone', name: 'Stone counter', k: 2.8, rc: 2.2e6 },
  { id: 'softplastic', name: 'Plastic bottle or tub', k: 0.4, rc: 2.0e6, note: 'thin wall with water behind it is modelled separately' },
  { id: 'cardboard', name: 'Cardboard', k: 0.07, rc: 0.5e6 },
  { id: 'fabric', name: 'Fabric', k: 0.05, rc: 0.25e6 },
  { id: 'leather', name: 'Leather', k: 0.16, rc: 1.3e6 },
  { id: 'rubber', name: 'Rubber or silicone', k: 0.2, rc: 1.7e6 },
  { id: 'water', name: 'Water', k: 0.6, rc: 4.18e6 },
  { id: 'ice', name: 'Ice or frozen food', k: 2.0, rc: 1.9e6 },
]
export const material = (id: string): Material => MATERIALS.find(m => m.id === id) ?? MATERIALS[1]
