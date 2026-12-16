# Security Camera v1.0.0 公開手順（MCPEDL / CurseForge）

## 公開状況（2026-12-17）

- CurseForge: **公開済み**
  - 公開 URL: https://www.curseforge.com/minecraft-bedrock/addons/security-camera
  - 管理画面: https://authors.curseforge.com/#/projects/1876807
  - slug: `security-camera`
  - ファイル: `Security Camera v1.0.0`（Release / 26.70）— Approved
  - 画像: スクリーンショット8枚 + MCPEDL サムネイル（タイトル `MCPEDL`）
  - ライセンス: MIT / Allow distribution to 3rd party
- クラフターズコロニー: **公開済み** — https://minecraft-mcworld.com/282624/
- AORIN: **公開済み** — https://aorin.net/v/Security-Camera-t5rF/
- MCPEDL: 同期待ち（2026-12-17 時点で未公開）
  - 同期 URL: https://mcpedl.com/security-camera/
- 自動監視: 1時間ごとに CurseForge 公開ページ・管理画面・MCPEDL を確認し、変更時のみ Discord Webhook に通知

## 先に知っておくこと

現在の MCPEDL は **CurseForge からプロジェクトを同期する方式**です。
MCPEDL に直接アップロードする画面はなく、CurseForge でプロジェクトを作成し、
最初のファイルが承認されると MCPEDL に自動で掲載されます。

同期の条件:

- Game: **Minecraft Bedrock**
- License の **Project Distribution** で *allow 3rd party distribution* を有効にする
- CurseForge の slug を MCPEDL 側の URL と一致させる（初回は CurseForge 側で決めてよい）
- ギャラリー画像の1枚のタイトルを **`MCPEDL`** にする（最初の20枚以内、720×340 推奨）

そのため、この手順書は CurseForge の作成画面を基準にしています。

## 1. 用意するファイル

| 用途 | ファイル | 状態 |
| --- | --- | --- |
| プロジェクト画像（アバター） | `art/pack_icon_512.png` | あり |
| MCPEDL サムネイル 720×340 | `art/mcpedl_thumbnail_720x340.png` | あり |
| アドオンファイル | `security-camera_v1.0.0.mcaddon` | あり |
| スクリーンショット 8枚 | `screenshots/01〜08` | あり |
| ライセンス | MIT | 決定済み（`LICENSE`） |

### スクリーンショット（この順で並べる）

1. `01-cameras.jpg` — 黒カメラと白カメラを並べた外観
2. `02-aim.jpg` — クリックで向きを「上」に変更したところ
3. `03-camera-settings.jpg` — カメラ名と夜間モードの設定画面
4. `04-monitor-item.jpg` — 監視モニターを持っているところ
5. `05-camera-list.jpg` — モニターのカメラ一覧
6. `06-camera-view.jpg` — 監視中の視点
7. `07-night-vision.jpg` — 夜間モード ON の見え方
8. `08-controls.jpg` — 監視コントロール画面

MCPEDL / CurseForge は画像なしだと審査で止まりやすいので、最低3枚は用意します。

## 2. プロジェクト設定（コピペ用）

| 項目 | 値 |
| --- | --- |
| Project name | `Security Camera` |
| Slug | `security-camera` |
| Summary | 下の「短い説明」 |
| Game | `Minecraft Bedrock` |
| Project class | `Addons` |
| Categories | `Utility`（なければ `Technology`） |
| License | `MIT` |
| Project Distribution | **allow 3rd party distribution を有効** |

### 短い説明（英語）

```
Black and white security cameras plus a monitor tablet. Aim cameras in six directions, name them, toggle night vision, and watch through a hotbar remote.
```

### 短い説明（日本語）

```
黒・白の防犯カメラと監視モニター。6方向の向き変更、カメラ名、夜間モード、ホットバーのリモコン操作に対応。
```

## 3. 説明文（英語・HTML）

```html
<h2>Security Camera</h2>
<p>Turn your base into a monitored facility. This add-on adds black and white security cameras and a monitor tablet that lets you jump into any camera's view.</p>

<h2>Features</h2>
<ul>
  <li>Black and white camera blocks</li>
  <li>Click a camera to cycle its aim: north, east, south, west, up, down</li>
  <li>The lens is drawn only on the aimed face</li>
  <li>Hold the monitor and click a camera to set its name and toggle night vision</li>
  <li>Use the monitor to open a list of cameras in the same dimension</li>
  <li>While watching, the hotbar is replaced with five remotes: previous, next, night vision, exit, menu</li>
  <li>Your original hotbar items are moved to the inventory and restored when you exit</li>
  <li>Camera names, night vision settings and up to 32 cameras are saved per world</li>
</ul>

<h2>How to use</h2>
<ol>
  <li>Craft the camera and the monitor, or take them from the creative inventory.</li>
  <li>Place a camera and click it until the lens faces the area you want to watch.</li>
  <li>Hold the monitor and click the camera to give it a name and enable night vision.</li>
  <li>Use the monitor to open the camera list and select a camera.</li>
  <li>Press sneak or run <code>/security_camera:exit</code> to stop watching.</li>
</ol>

<h2>Notes</h2>
<ul>
  <li>No video or images are recorded. Use your device's screenshot feature.</li>
  <li>The camera view ends automatically after 60 seconds.</li>
  <li>Up to 32 cameras per world.</li>
  <li>Requires Minecraft Bedrock 1.26.70 or newer. No experimental toggles required.</li>
</ul>

<h2>License</h2>
<p>MIT</p>
```

## 4. 説明文（日本語・HTML）

```html
<h2>Security Camera — 防犯カメラ</h2>
<p>拠点を監視施設に。黒・白の防犯カメラと、カメラ視点に切り替えられる監視モニターを追加します。</p>

<h2>特徴</h2>
<ul>
  <li>黒防犯カメラ / 白防犯カメラ</li>
  <li>カメラをクリックするたびに 北 → 東 → 南 → 西 → 上 → 下 と向きを変更</li>
  <li>レンズは設定した面だけに表示</li>
  <li>モニターを持ってカメラをクリックすると、カメラ名と夜間モードを設定</li>
  <li>モニターを使うと同じディメンションのカメラ一覧を表示</li>
  <li>監視中はホットバーがリモコン5つ（前へ / 次へ / 夜間 / 終了 / メニュー）に自動で切り替わり、終了時に元へ戻る</li>
  <li>カメラ名・夜間モード・最大32台のカメラをワールドごとに保存</li>
</ul>

<h2>使い方</h2>
<ol>
  <li>カメラとモニターをクラフト、またはクリエイティブから入手</li>
  <li>カメラを設置し、クリックしてレンズの向きを合わせる</li>
  <li>モニターを持ってカメラをクリックし、名前と夜間モードを設定</li>
  <li>モニターを使ってカメラ一覧を開き、カメラを選ぶ</li>
  <li>スニーク または <code>/security_camera:exit</code> で終了</li>
</ol>

<h2>注意</h2>
<ul>
  <li>画像・動画の保存機能はありません。撮影は端末のスクリーンショットを使用してください</li>
  <li>カメラ視点は60秒で自動終了します</li>
  <li>カメラは最大32台まで</li>
  <li>Minecraft 統合版 1.26.70 以降が必要です。実験的機能の有効化は不要です</li>
</ul>
```

## 5. ファイルのアップロード

| 項目 | 値 |
| --- | --- |
| File | `security-camera_v1.0.0.mcaddon` |
| Display name | `Security Camera v1.0.0` |
| Release type | `Release` |
| Game version | `1.26.70` 以降 |
| Changelog | `First public release.` |

BP 単体 / RP 単体の `.mcpack` はアップロード不要です。mcaddon 1つで両方入ります。

## 6. 画像の設定

1. アバター（プロジェクト画像）に `art/pack_icon_512.png`
2. ギャラリーに `screenshots/01〜08` を番号順で追加
3. `art/mcpedl_thumbnail_720x340.png` を追加し、画像タイトルを **`MCPEDL`** に変更
4. この画像が最初の20枚以内にあることを確認

## 7. 公開後の確認

1. CurseForge でファイルが承認されるまで待つ
2. MCPEDL のプロジェクトページに「Published on CurseForge」が出るか確認
3. 出ない場合は、slug の一致・アカウント連携・distribution 設定を見直す
4. 公開 URL を控えて、GitHub の README にリンクを追加する

## 8. 審査で止まりやすい点

- 説明文が短い、または機能が具体的でない → 上の説明文をそのまま使う
- 外部ダウンロードリンクを書く → 書かない（ファイルは CurseForge に置く）
- 画像がない → スクリーンショットを最低3枚
- バージョン表記の不一致 → ファイル名・表示名・バージョンをすべて `1.0.0` に揃える

## 9. 動作要件

- Minecraft Bedrock 1.26.70 以降
- スクリプトは `@minecraft/server` 2.12.0 / `@minecraft/server-ui` 2.4.0 の安定版を使用
- 実験的機能の有効化は不要
