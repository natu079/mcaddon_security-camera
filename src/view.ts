export type ViewFacing = "north" | "east" | "south" | "west" | "up" | "down";

/**
 * Distance from the camera block center toward the lens face where the free
 * camera is placed. 0.5 would be exactly on the block face; staying slightly
 * inside (0.42) avoids clipping into a block in front while keeping the view
 * close to the lens surface instead of the recessed block center.
 */
export const CAMERA_VIEW_FORWARD_OFFSET = 0.42;

/** Unit vector for the direction the camera lens faces. */
export function viewFacingVector(facing: ViewFacing): { x: number; y: number; z: number } {
  switch (facing) {
    case "north":
      return { x: 0, y: 0, z: -1 };
    case "south":
      return { x: 0, y: 0, z: 1 };
    case "east":
      return { x: 1, y: 0, z: 0 };
    case "west":
      return { x: -1, y: 0, z: 0 };
    case "up":
      return { x: 0, y: 1, z: 0 };
    case "down":
      return { x: 0, y: -1, z: 0 };
  }
}

/**
 * Free-camera position for a camera block. The viewpoint is centered on the
 * block and shifted toward the lens face so embedding the block flush in a wall
 * does not look like peering out through a 1x1 hole.
 */
export function cameraViewLocation(
  x: number,
  y: number,
  z: number,
  facing: ViewFacing
): { x: number; y: number; z: number } {
  const direction = viewFacingVector(facing);
  return {
    x: x + 0.5 + direction.x * CAMERA_VIEW_FORWARD_OFFSET,
    y: y + 0.5 + direction.y * CAMERA_VIEW_FORWARD_OFFSET,
    z: z + 0.5 + direction.z * CAMERA_VIEW_FORWARD_OFFSET,
  };
}
