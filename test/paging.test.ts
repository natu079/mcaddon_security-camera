import test from "node:test";
import assert from "node:assert/strict";
import { clampPage, getPageCount } from "../src/paging";

test("ページ数の計算", () => {
  assert.equal(getPageCount(0, 8), 1);
  assert.equal(getPageCount(1, 8), 1);
  assert.equal(getPageCount(8, 8), 1);
  assert.equal(getPageCount(9, 8), 2);
  assert.equal(getPageCount(64, 8), 8);
  assert.equal(getPageCount(64, 0), 64);
  assert.equal(getPageCount(Number.NaN, 8), 1);
});

test("ページ番号のクランプ", () => {
  assert.equal(clampPage(-1, 8), 0);
  assert.equal(clampPage(0, 8), 0);
  assert.equal(clampPage(7, 8), 7);
  assert.equal(clampPage(99, 8), 7);
  assert.equal(clampPage(Number.NaN, 8), 0);
  assert.equal(clampPage(2, 0), 0);
});
