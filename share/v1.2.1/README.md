# Security Camera v1.2.1 共有用キット

Minecraft のアドオン共有サイトにアップロードするための一式です。

## v1.2.1 の変更点

- **壁すり抜け修正**: カメラを壁にレンズ向きで設置したとき、壁の奥が透けて見える問題を修正
  - カメラブロックの描画方法を `alpha_test_single_sided` に変更（見た目は不透明のまま、隣接ブロックの面がカリングされない）
- **壁埋め込み時の見え方修正**: カメラを壁に埋め込んで `□◽️□` のように設置したとき、穴からのぞいているような見え方になる問題を修正
  - カメラ視点をブロック中心からレンズ面寄り（0.42 ブロック前）へ移動し、左右・上下も中央に揃えた
- 任意の夜間ゲーム連携（`nt_phase=1` の間は60秒自動終了を無効化、`sc_viewing` へ監視人数を出力）
- 日本語／英語の自動切替、最大64台・ページ切替、リモコン5個、カメラ解除ウォッチドッグは継続

## ファイル

- `security-camera_v1.2.1.mcaddon` — これをアップロードするのが基本
- `security-camera_v1.2.1_BP.mcpack` — BP 単体
- `security-camera_v1.2.1_RP.mcpack` — RP 単体
- `pack_icon_512.png` — サイトのプロジェクト画像用
- `mcpedl_thumbnail_720x340.png` — MCPEDL 同期用サムネイル（画像タイトルを `MCPEDL` にする）
- `description-ja.txt` / `description-en.txt` — 説明文
- `screenshots/` — 掲載用スクリーンショット9枚

## アップロード情報

- バージョン: `1.2.1`
- ファイル: `security-camera_v1.2.1.mcaddon`
- Display name: `Security Camera v1.2.1`
- Release type: `Release`
- Game version: `1.26.70` 以降
- Changelog: `Fixed camera wall clipping (no seeing through adjacent blocks) and repositioned the camera viewpoint near the lens face so cameras embedded in walls no longer look like peering through a hole.`
