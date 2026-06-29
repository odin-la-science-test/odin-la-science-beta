import { useMemo } from 'react';
import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';

import { mergeWellColors, type Well } from '../types';

// ===============================================================
// PLATE 3D — a three.js / react-three-fiber view of the plate. Each position is
// a small cylinder ("well"), coloured by the additive merge of its contents.
// Orbit to inspect. Reads the same data as the 2D grid.
// ===============================================================

const PLATE_LAYOUTS: Record<string, { rows: string[]; cols: number[] }> = {
  '6': { rows: ['A', 'B'], cols: [1, 2, 3] },
  '12': { rows: ['A', 'B', 'C'], cols: [1, 2, 3, 4] },
  '24': { rows: ['A', 'B', 'C', 'D'], cols: [1, 2, 3, 4, 5, 6] },
  '48': { rows: ['A', 'B', 'C', 'D', 'E', 'F'], cols: [1, 2, 3, 4, 5, 6, 7, 8] },
  '96': {
    rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    cols: Array.from({ length: 12 }, (_, i) => i + 1),
  },
  '384': {
    rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'],
    cols: Array.from({ length: 24 }, (_, i) => i + 1),
  },
};

interface WellCellProps {
  x: number;
  z: number;
  color: string | null;
  radius: number;
}

function WellCell({ x, z, color, radius }: Readonly<WellCellProps>) {
  return (
    <mesh position={[x, 0.25, z]}>
      <cylinderGeometry args={[radius, radius, 0.5, 24]} />
      <meshStandardMaterial color={color ?? '#f3f4f6'} />
    </mesh>
  );
}

export function Plate3D({ wells, format }: Readonly<{ wells: Well[]; format: string }>) {
  const layout = PLATE_LAYOUTS[format] ?? PLATE_LAYOUTS['96']!;
  const byPos = useMemo(
    () => new Map(wells.map((w) => [`${w.row}${w.column}`, w])),
    [wells],
  );

  const spacing = 1.2;
  const radius = 0.45;
  const width = (layout.cols.length - 1) * spacing;
  const depth = (layout.rows.length - 1) * spacing;

  return (
    <div className="h-[420px] w-full overflow-hidden rounded-lg border border-border/40 bg-muted/10">
      <Canvas camera={{ position: [0, Math.max(width, depth) * 0.9, depth * 1.3 + 6], fov: 45 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[10, 20, 10]} intensity={0.8} />
        <group position={[-width / 2, 0, -depth / 2]}>
          {/* Plate base */}
          <mesh position={[width / 2, -0.15, depth / 2]}>
            <boxGeometry args={[width + 1.5, 0.3, depth + 1.5]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          {layout.rows.map((row, ri) =>
            layout.cols.map((col, ci) => {
              const well = byPos.get(`${row}${col}`);
              const color = well ? mergeWellColors(well.contents.map((c) => c.color)) : null;
              return (
                <WellCell
                  key={`${row}${col}`}
                  x={ci * spacing}
                  z={ri * spacing}
                  color={color}
                  radius={radius}
                />
              );
            }),
          )}
        </group>
        <OrbitControls enablePan enableZoom enableRotate />
      </Canvas>
    </div>
  );
}
