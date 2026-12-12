import { BaseEdge } from '@xyflow/react';

/**
 * Orthogonal connector for links that span a long distance (or point back up
 * the map). It leaves the source sideways into the nearest free gutter, runs
 * straight down or up that gutter, and enters the target from the same side, so
 * the line never crosses another card.
 */
export default function OuterEdge({ id, sourceX, sourceY, targetX, targetY, data, style, markerEnd }) {
  const corridorX = data?.corridorX;
  if (corridorX == null || Math.abs(targetY - sourceY) < 20) {
    return (
      <BaseEdge
        id={id}
        path={`M ${sourceX},${sourceY} L ${targetX},${targetY}`}
        style={style}
        markerEnd={markerEnd}
      />
    );
  }

  const dirSource = corridorX >= sourceX ? 1 : -1;
  const dirTarget = corridorX >= targetX ? 1 : -1;
  const down = targetY > sourceY ? 1 : -1;
  const radius = 10;

  const path = [
    `M ${sourceX},${sourceY}`,
    `H ${corridorX - dirSource * radius}`,
    `Q ${corridorX},${sourceY} ${corridorX},${sourceY + down * radius}`,
    `V ${targetY - down * radius}`,
    `Q ${corridorX},${targetY} ${corridorX - dirTarget * radius},${targetY}`,
    `L ${targetX},${targetY}`,
  ].join(' ');

  return <BaseEdge id={id} path={path} style={style} markerEnd={markerEnd} />;
}
