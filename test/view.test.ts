import test from "node:test";
import assert from "node:assert/strict";
import {
  CAMERA_VIEW_FORWARD_OFFSET,
  cameraViewLocation,
  viewFacingVector,
} from "../src/view";

test("向きごとの視線ベクトル", () => {
  assert.deepEqual(viewFacingVector("north"), { x: 0, y: 0, z: -1 });
  assert.deepEqual(viewFacingVector("south"), { x: 0, y: 0, z: 1 });
  assert.deepEqual(viewFacingVector("east"), { x: 1, y: 0, z: 0 });
  assert.deepEqual(viewFacingVector("west"), { x: -1, y: 0, z: 0 });
  assert.deepEqual(viewFacingVector("up"), { x: 0, y: 1, z: 0 });
  assert.deepEqual(viewFacingVector("down"), { x: 0, y: -1, z: 0 });
});

test("カメラ視点はブロック中心からレンズ側へ前寄り・左右上下は中央", () => {
  const east = cameraViewLocation(10, 20, 30, "east");
  assert.equal(east.x, 10.5 + CAMERA_VIEW_FORWARD_OFFSET);
  assert.equal(east.y, 20.5);
  assert.equal(east.z, 30.5);

  const west = cameraViewLocation(10, 20, 30, "west");
  assert.equal(west.x, 10.5 - CAMERA_VIEW_FORWARD_OFFSET);
  assert.equal(west.y, 20.5);
  assert.equal(west.z, 30.5);

  const north = cameraViewLocation(10, 20, 30, "north");
  assert.equal(north.x, 10.5);
  assert.equal(north.y, 20.5);
  assert.equal(north.z, 30.5 - CAMERA_VIEW_FORWARD_OFFSET);

  const south = cameraViewLocation(10, 20, 30, "south");
  assert.equal(south.x, 10.5);
  assert.equal(south.y, 20.5);
  assert.equal(south.z, 30.5 + CAMERA_VIEW_FORWARD_OFFSET);

  const up = cameraViewLocation(10, 20, 30, "up");
  assert.equal(up.x, 10.5);
  assert.equal(up.y, 20.5 + CAMERA_VIEW_FORWARD_OFFSET);
  assert.equal(up.z, 30.5);

  const down = cameraViewLocation(10, 20, 30, "down");
  assert.equal(down.x, 10.5);
  assert.equal(down.y, 20.5 - CAMERA_VIEW_FORWARD_OFFSET);
  assert.equal(down.z, 30.5);
});

test("視点はカメラブロックの内側に収まる", () => {
  assert.ok(CAMERA_VIEW_FORWARD_OFFSET > 0.35 && CAMERA_VIEW_FORWARD_OFFSET < 0.5);
});
