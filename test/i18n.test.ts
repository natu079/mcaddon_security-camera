import test from "node:test";
import assert from "node:assert/strict";
import { langOfLocale, t } from "../src/i18n";

test("ロケール判定: 日本語は ja、それ以外は en", () => {
  assert.equal(langOfLocale("ja_JP"), "ja");
  assert.equal(langOfLocale("JA_jp"), "ja");
  assert.equal(langOfLocale("en_US"), "en");
  assert.equal(langOfLocale("es_ES"), "en");
  assert.equal(langOfLocale("zh_CN"), "en");
  assert.equal(langOfLocale(undefined), "en");
  assert.equal(langOfLocale(null), "en");
});

test("メッセージのプレースホルダー置換", () => {
  assert.match(t("ja", "camera_limit", { max: 32 }), /32台/);
  assert.match(t("en", "camera_limit", { max: 32 }), /32 cameras/);
  assert.equal(t("ja", "facing_north"), "北");
  assert.equal(t("en", "facing_north"), "North");
  assert.equal(t("en", "watching", { name: "Gate", facing: "North" }), "Watching: Gate (North)");
  assert.equal(t("ja", "watching", { name: "門", facing: "北" }), "監視中: 門（北向き）");
  assert.equal(t("en", "turned_facing", { name: "Gate", facing: "East" }), "Turned Gate to face East");
});

test("日英で主要キーの文言が異なる", () => {
  for (const key of ["prefix", "monitor_title", "control_title", "settings_title", "exit_done"] as const) {
    assert.notEqual(t("ja", key), t("en", key), key);
  }
});
