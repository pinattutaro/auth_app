## Auth App
認証機能を持ったアプリケーションのサンプル。

## 機能
### ユーザ機能
- サインアップ
- サインイン
- サインアウト
- 現在時刻の取得

### 認証機能
- JWTによる認証(Access Token: 15min)
- サーバ管理セッション(Refresh Token: 30days)
- Access Tokenの自動更新
- tokenはhttpOnly Cookieに保存
- サインアップ・サインインのレート制限

## スクリーンショット
|  |  |
| --- | --- |
| ![signup](./img/signup.png) | ![login](./img/login.png) |
| サインアップ画面 | サインイン画面 |
|  |  |
| ![init](./img/initial.png) | ![home](./img/home.png) |
| 初期画面 | ホーム画面 |
|  |  |
| ![login_failed](./img/rate_limit.png) |  |
| レート制限 |  |

## 制作時間
- 合計: 10時間

## 環境
### ``` docker-compoese.yml ```
``` yml
services:
  db:
    image: postgis/postgis:15-3.4
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: auth_app
    ports:
      - "5432:5432"

  redis:
    image: redis:7
    ports:
      - "6379:6379"
```

### ``` .env ```
```env
DATABASE_URL=""
JWT_SECRET=""
API_BASE_URL=""
```