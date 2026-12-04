import { Compass, Maximize2, Minimize2, RotateCw } from 'lucide-react';
import {
  DungeonDefinition,
  DungeonProgressSnapshot,
  RoomType,
} from '../../utils/worldDungeonLogic';

interface DungeonMiniMapProps {
  definition: DungeonDefinition;
  progress: DungeonProgressSnapshot;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  rotateWithPlayer: boolean;
  onToggleRotate: () => void;
  expanded: boolean;
  onToggleExpand: () => void;
}

function getRoomFillStroke(type: RoomType, discovered: boolean): { fill: string; stroke: string } {
  if (!discovered) {
    return { fill: '#0b101b', stroke: '#1e293b' };
  }
  switch (type) {
    case 'StartingRoom':
      return { fill: '#1e293b', stroke: '#38bdf8' };
    case 'TreasureRoom':
      return { fill: '#292011', stroke: '#fbbf24' };
    case 'SafeRoom':
      return { fill: '#0c2333', stroke: '#22d3ee' };
    case 'BossRoomPlaceholder':
      return { fill: '#2c1117', stroke: '#f87171' };
    case 'SecretRoom':
      return { fill: '#241336', stroke: '#c084fc' };
    case 'PuzzleRoom':
      return { fill: '#19213c', stroke: '#818cf8' };
    case 'ExitRoom':
      return { fill: '#0d2922', stroke: '#34d399' };
    default:
      return { fill: '#1f2636', stroke: '#64748b' };
  }
}

export function DungeonMiniMap({
  definition,
  progress,
  playerX,
  playerZ,
  playerYaw,
  rotateWithPlayer,
  onToggleRotate,
  expanded,
  onToggleExpand,
}: DungeonMiniMapProps) {
  // World coordinates: X in [-27, 24], Z in [-8, 97].
  // In SVG: top is +Z (North), right is +X (East), so svgX = x, svgY = -z.
  const viewHalf = expanded ? 58 : 26;
  const centerX = expanded ? -1.5 : playerX;
  const centerY = expanded ? -44 : -playerZ;
  const vb = `${centerX - viewHalf} ${centerY - viewHalf} ${viewHalf * 2} ${viewHalf * 2}`;

  const rotationDeg = rotateWithPlayer ? (-playerYaw * 180) / Math.PI : 0;

  return (
    <div
      data-testid={expanded ? 'dungeon-minimap-expanded' : 'dungeon-minimap-compact'}
      className={`overflow-hidden rounded-xl border border-slate-700/90 bg-slate-950/90 text-slate-100 shadow-lg ${
        expanded ? 'w-full max-w-md p-3' : 'w-32 p-1.5 sm:w-48 sm:p-2'
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-1.5 sm:mb-1.5 sm:gap-2">
        <div className="flex items-center gap-1 min-w-0 sm:gap-1.5">
          <Compass className="h-3 w-3 shrink-0 text-amber-400 sm:h-3.5 sm:w-3.5" />
          <span className="truncate text-[10px] font-semibold tracking-wide text-slate-200 uppercase sm:text-[11px]">
            {expanded ? 'Tactical Map & Fog of War' : 'MiniMap'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleRotate}
            title={rotateWithPlayer ? 'Rotation: Follow Hero' : 'Rotation: Fixed North'}
            aria-label="Toggle minimap rotation"
            className={`rounded p-1 transition-colors ${
              rotateWithPlayer
                ? 'bg-amber-500/25 text-amber-300'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <RotateCw className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onToggleExpand}
            title={expanded ? 'Collapse Map' : 'Expand Map'}
            aria-label={expanded ? 'Collapse minimap' : 'Expand minimap'}
            className="rounded bg-slate-800 p-1 text-slate-300 transition-colors hover:bg-slate-700"
          >
            {expanded ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
          </button>
        </div>
      </div>

      <div
        className={`relative overflow-hidden rounded-lg border border-slate-800 bg-slate-950 ${
          expanded ? 'h-80 w-full' : 'h-24 w-full sm:h-36'
        }`}
      >
        <svg viewBox={vb} className="h-full w-full" aria-label="Dungeon MiniMap">
          <g transform={`rotate(${rotationDeg} ${playerX} ${-playerZ})`}>
            {/* Corridors */}
            {definition.corridors.map((corr) => {
              if (
                corr.id === 'corr_secret_narrow' &&
                !progress.discoveredSecretRoomIds.includes('room_secret')
              ) {
                return null;
              }
              const w = corr.bounds.maxX - corr.bounds.minX;
              const h = corr.bounds.maxZ - corr.bounds.minZ;
              return (
                <rect
                  key={corr.id}
                  x={corr.bounds.minX}
                  y={-corr.bounds.maxZ}
                  width={w}
                  height={h}
                  fill="#161f30"
                  stroke="#334155"
                  strokeWidth={0.45}
                />
              );
            })}

            {/* Rooms (Fog of War hides SecretRoom until discovered) */}
            {definition.rooms.map((room) => {
              const secretHidden =
                room.secretRoom && !progress.discoveredSecretRoomIds.includes(room.id);
              if (secretHidden) return null;

              const discovered = progress.discoveredRoomIds.includes(room.id);
              const { fill, stroke } = getRoomFillStroke(room.type, discovered);
              const w = room.bounds.maxX - room.bounds.minX;
              const h = room.bounds.maxZ - room.bounds.minZ;
              const cx = (room.bounds.minX + room.bounds.maxX) * 0.5;
              const cy = -((room.bounds.minZ + room.bounds.maxZ) * 0.5);

              return (
                <g key={room.id}>
                  <rect
                    x={room.bounds.minX}
                    y={-room.bounds.maxZ}
                    width={w}
                    height={h}
                    rx={0.7}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={discovered ? 0.65 : 0.35}
                    strokeDasharray={discovered ? undefined : '1.4 1.2'}
                  />
                  {expanded && discovered && (
                    <text
                      x={cx}
                      y={cy + 2.4}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={2.05}
                      fontWeight={600}
                      fill="#e2e8f0"
                      opacity={0.78}
                    >
                      {room.type === 'BossRoomPlaceholder'
                        ? 'Boss'
                        : room.type.replace('Room', '')}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Doors */}
            {definition.doors.map((door) => {
              const unlocked =
                !door.startsLocked || progress.unlockedDoorIds.includes(door.id);
              const open = progress.openDoorIds.includes(door.id);
              const color = open ? '#22d3ee' : unlocked ? '#f59e0b' : '#ef4444';
              const w = door.orientation === 'z_pass' ? door.width : 1.0;
              const h = door.orientation === 'z_pass' ? 1.0 : door.width;
              return (
                <rect
                  key={door.id}
                  x={door.position.x - w * 0.5}
                  y={-door.position.z - h * 0.5}
                  width={w}
                  height={h}
                  fill={color}
                  opacity={open ? 0.5 : 0.95}
                />
              );
            })}

            {/* Treasure Chests */}
            {definition.chests.map((chest) => {
              const secretRoomHidden =
                chest.roomId === 'room_secret' &&
                !progress.discoveredSecretRoomIds.includes('room_secret');
              if (secretRoomHidden) return null;
              const opened = progress.openedChestIds.includes(chest.id);
              return (
                <circle
                  key={chest.id}
                  cx={chest.position.x}
                  cy={-chest.position.z}
                  r={opened ? 0.75 : 1.05}
                  fill={opened ? '#475569' : '#fbbf24'}
                  stroke="#0f172a"
                  strokeWidth={0.35}
                />
              );
            })}

            {/* Exit Portal */}
            {definition.props
              .filter((p) => p.kind === 'exit_portal' || p.kind === 'checkpoint_shrine')
              .map((p) => (
                <circle
                  key={p.id}
                  cx={p.position.x}
                  cy={-p.position.z}
                  r={1.3}
                  fill={p.kind === 'exit_portal' ? '#34d399' : '#38bdf8'}
                  stroke="#ffffff"
                  strokeWidth={0.35}
                />
              ))}

            {/* Player Arrow */}
            <g
              transform={`translate(${playerX} ${-playerZ}) rotate(${
                (playerYaw * 180) / Math.PI
              })`}
            >
              <polygon
                points="0,-2.3 1.5,1.6 0,0.8 -1.5,1.6"
                fill="#ffffff"
                stroke="#f59e0b"
                strokeWidth={0.45}
              />
            </g>
          </g>
        </svg>

        {!expanded && (
          <span className="pointer-events-none absolute top-1 left-1.5 text-[9px] font-bold text-slate-400">
            N
          </span>
        )}
      </div>

      {expanded && (
        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-white ring-1 ring-amber-400" /> Hero
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Chest
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-sky-400" /> Safe Checkpoint
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Exit Portal
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 bg-rose-500" /> Locked Door
          </span>
        </div>
      )}
    </div>
  );
}
