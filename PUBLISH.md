# 公開用メモ（非公式プラットフォーム）

公式 Marketplace は Partner Program の審査が必要なため、まずは非公式プラットフォームで実績を作る方針です。

## おすすめの公開先

| サイト | 向いている理由 | 注意点 |
| --- | --- | --- |
| **CurseForge** | Bedrock アドオンの投稿先として知名度が高い。ダウンロード数・フォロワーが残る | プロジェクト作成とファイル審査あり |
| **MCPEDL** | Bedrock アドオン専門の老舗コミュニティ。検索流入が多い | 投稿後に運営確認がある |
| **GitHub Releases** | 開発者向け。ソースと更新履歴を公開できる | 一般プレイヤーには少し敷居が高い |
| **Planet Minecraft** | スクリーンショット中心で見せられる | Bedrock 対応形式を確認 |
| **X / YouTube / Discord** | 短い紹介動画やスクリーンショットで拡散 | 継続投稿が重要 |

まずは **CurseForge + MCPEDL + GitHub Release** の3つを同じバージョンで揃えるのがおすすめです。

## プロジェクト情報（コピペ用）

### タイトル

- 日本語: `Security Camera — 防犯カメラ`
- English: `Security Camera`

### 短い説明

- 日本語: `黒・白の防犯カメラと監視モニター。6方向の向き変更、カメラ名、夜間モード、ホットバーリモコンに対応。`
- English: `Black and white security cameras with a monitor tablet. Six-way aiming, camera names, night vision, and hotbar remote controls.`

### 説明文（日本語）

```text
黒防犯カメラ・白防犯カメラ・監視モニターの3つで監視ネットワークを作るアドオンです。

■ 防犯カメラ
・設置したときの視線に近い方向を初期の向きとして記録
・クリックするたびに 北 → 東 → 南 → 西 → 上 → 下 と向きを変更
・レンズは設定した面だけに表示
・モニターを持ってカメラをクリックすると、カメラ名と夜間モードを設定

■ 監視モニター
・同じディメンションのカメラ一覧を表示
・選んだカメラの位置・向きに視点を切り替え
・監視開始時にホットバーがリモコン4つへ自動で切り替わり、終了時に元へ戻る
・前へ / 次へ / 夜間 / 終了 / メニュー をホットバーから操作
・モニターをもう一度使うと操作画面も表示

■ 注意
・画像の保存は行いません。撮影は端末のスクリーンショットを使用してください
・カメラ視点は60秒で自動終了します
・カメラは最大32台まで
```

### 説明文（English）

```text
Build a monitoring network with black and white security cameras plus a monitor tablet.

Features:
- Black and white camera blocks
- Click a camera to cycle its facing direction (north, east, south, west, up, down)
- The lens is shown only on the selected face
- Hold the monitor and click a camera to set its name and night vision mode
- Open the camera list from the monitor and switch to that camera's viewpoint
- While viewing, the hotbar is automatically replaced with four remotes (previous / next / night vision / exit) and restored on exit
- Camera names, night vision, and up to 32 cameras are saved

Notes:
- No image files are saved. Use your device's screenshot feature.
- Camera view ends automatically after 60 seconds.
```

### タグ候補

`Minecraft`, `Bedrock`, `Addon`, `Security Camera`, `Camera`, `Monitor`, `Surveillance`, `Utility`, `Japanese`

### カテゴリ候補

- CurseForge: Minecraft Bedrock / Addons / Utility
- MCPEDL: Addons / Utility

## スクリーンショット候補

1. 黒カメラと白カメラを並べた外観
2. カメラをクリックして向きが変わる様子
3. モニターのカメラ一覧
4. 監視中の視点
5. ホットバーの4つのリモコン
6. 夜間モードの見え方
7. カメラ名の設定画面

## 公開手順

1. `npm run build` で `dist/security-camera_vX.Y.Z.mcaddon` を作る
2. GitHub にタグと Release を作成し、`.mcaddon` / BP / RP を添付
3. CurseForge でプロジェクト作成 → Bedrock アドオンとして `.mcaddon` をアップロード
4. MCPEDL に同じ説明・スクリーンショット・ダウンロードリンクを投稿
5. X / Discord などで短い紹介とリンクを共有
6. コメントや不具合報告を次バージョンに反映

## ライセンス

公開前に決めてください。

- **MIT**: 改造・再配布を許可したい場合
- **All Rights Reserved**: 改変や再配布を制限したい場合

CurseForge はプロジェクト作成時にライセンス選択が必要です。

## 実績作りの進め方

- 小さくても完成度の高いアドオンを継続的に出す
- 日英両方の説明を用意する
- バージョン更新と changelog を欠かさない
- スクリーンショットより短い動画/GIF の方が伝わりやすい
- ダウンロード数だけでなく、コメント返信と更新頻度も実績になる
