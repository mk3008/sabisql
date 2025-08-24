# SabiSQL

**PostgreSQLクエリエディタとデータベース管理CLIツール**

## 概要

SabiSQLは、PostgreSQL専用のクエリエディタとデータベース管理ツールです。npm CLIパッケージとして配布され、実際のPostgreSQLデータベースに接続してSQL開発を支援するWebベースのインターフェースを提供します。

## 特徴

- **PostgreSQLクエリエディタ**: シンタックスハイライトと自動補完機能付きのWebベースSQLエディタ
- **データベース接続管理**: 安全なPostgreSQL接続処理と認証情報管理
- **ファイルベースSQLワークスペース**: SQLクエリをファイル形式で整理・管理
- **クエリ結果表示**: テーブル形式での結果表示とエクスポート機能（CSV、JSON）
- **リアルタイムクエリ実行**: 実際のPostgreSQLデータベースでのSQL実行
- **SQL自動整形**: 統一されたコードスタイルでのSQL自動整形

## インストールと使用方法

### 前提条件

- Node.js >= 18.0.0
- npm >= 9.0.0
- PostgreSQL server >= 12.0.0

### インストール

```bash
# グローバルインストール
npm install -g sabisql

# SabiSQLの起動
sabisql
```

### 基本的な使用方法

1. **SabiSQLの起動**: `sabisql` コマンドでWebインターフェースを起動
2. **データベース接続**: 左サイドバーでPostgreSQL接続を設定
3. **SQLファイル管理**: ファイルシステムでSQLクエリを整理
4. **クエリ実行**: エディタでSQLを編集し、Executeボタンで実行
5. **結果確認**: 下部パネルでクエリ結果を確認、CSV/JSON形式でエクスポート可能

## 開発環境のセットアップ

```bash
# リポジトリのクローン
git clone <repository-url>
cd sabisql

# 依存関係のインストール
npm install

# 開発サーバーの起動（フロントエンドとバックエンド両方）
npm run dev

# 分離した開発（別々のターミナルで実行）
npm run dev:backend  # バックエンドサーバー
npm run dev:frontend # フロントエンド開発サーバー
```

### 品質チェック

```bash
# 型チェック
npm run type-check

# リント
npm run lint

# テスト実行
npm run test

# E2Eテスト
npm run test:e2e

# ビルド
npm run build
```

## 使用ライブラリとライセンス

### 主要依存関係

- **[Hono](https://github.com/honojs/hono)**: 高速HTTPサーバーフレームワーク（MIT License）
- **[@hono/node-server](https://github.com/honojs/node-server)**: HonoのNode.jsアダプター（MIT License）
- **[rawsql-ts](https://github.com/hurui200320/rawsql-ts)**: SQL解析エンジン（MIT License）
- **[pg](https://github.com/brianc/node-postgres)**: PostgreSQL Node.jsクライアント（MIT License）
- **[Monaco Editor](https://github.com/microsoft/monaco-editor)**: 高機能コードエディタ（MIT License）
- **[React](https://github.com/facebook/react)**: UIライブラリ（MIT License）
- **[Commander.js](https://github.com/tj/commander.js)**: CLIフレームワーク（MIT License）
- **[keytar](https://github.com/atom/node-keytar)**: OSキーリング統合（MIT License）

### 開発・テスト依存関係

- **[TypeScript](https://github.com/microsoft/TypeScript)**: 型安全JavaScript（Apache License 2.0）
- **[Vite](https://github.com/vitejs/vite)**: ビルドツール（MIT License）
- **[Vitest](https://github.com/vitest-dev/vitest)**: テストフレームワーク（MIT License）
- **[Playwright](https://github.com/microsoft/playwright)**: E2Eテストフレームワーク（Apache License 2.0）
- **[ESLint](https://github.com/eslint/eslint)**: JavaScript/TypeScriptリンター（MIT License）

**詳細なライセンス条項**: 各ライブラリの完全なライセンス条項については [THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md) をご確認ください。

## ライセンス

MIT License - 詳細は [LICENSE](./LICENSE) ファイルを参照してください。
