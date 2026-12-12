# sandbox-frontend

## Overview

Sandbox-frontend is the frontend application for the sandbox project. It communicates with [sandbox-backend](../sandbox-backend) (main backend application). The project uses a feature-based folder structure.

Toodangus on see staatiline Vue SPA, mida serveerib nginx Docker konteineris. Kogu autentimine, õigused ja failide salvestus on backendi vastutus — frontend ainult kuvab ja saadab päringuid.

## Tehnoloogiad

* UI — Vue 3 (Composition API, `<script setup>`), Bootstrap 5, PrimeVue
* Store — Pinia
* Routing — Vue Router
* API — axios
* i18n — vue-i18n (eesti ja inglise keel)
* Graafikud — ECharts
* Build ja dev — Vite
* Toodangu server — nginx (`nginxinc/nginx-unprivileged`)

## Kohalik arendus

Nõuded: **Node.js 22.12+** (Vite 8 nõue), töötav sandbox-backend (vaikimisi `http://127.0.0.1:8000`).

```bash
cp .env.example .env
npm install
npm run dev          # http://localhost:8080
```

Backendi `CORS_ORIGINS` peab sisaldama frontendi aadressi (vaikimisi `http://localhost:8080`), muidu brauser blokeerib päringud ja cookie'd.

| Käsk | Kirjeldus |
|------|-----------|
| `npm run dev` | Vite arendusserver |
| `npm run build` | Toodangu build kausta `dist/` |
| `npm run preview` | Kohalik `dist/` eelvaade |

## Keskkonnamuutujad

Kõik `VITE_*` muutujad **põletatakse build'i ajal JS bundle'isse ja on avalikud** — igaüks näeb neid brauseri arendustööriistades. Saladusi (API võtmed, paroolid, upload key'd) siia panna ei tohi. Muutujaid loetakse ainult failides `src/config/env.js` ja `src/constants/constants.js`.

| Muutuja | Vaikimisi | Kirjeldus |
|---------|-----------|-----------|
| `VITE_API_PROTOCOL` | `http` | `http` või `https`. Toodangus alati `https`. |
| `VITE_API_HOST` | `127.0.0.1` | Backendi host, nagu seda näeb **kasutaja brauser** |
| `VITE_API_PORT` | `8000` | Backendi port (HTTPS puhul tavaliselt `443`) |
| `VITE_DEV_SERVER_PORT` | `8080` | Ainult `npm run dev` port |
| `VITE_SESSION_LENGTH_MIN` | `15` | Tegevusetuse taimeri pikkus minutites |
| `VITE_SESSION_LENGTH_REMINDER_BEFORE_END_MIN` | `1` | Mitu minutit enne lõppu hoiatatakse |
| `VITE_ASSET_MANUAL_REFRESH_TIME` | `15` | Populaarsete valuutade käsitsi uuendamise cooldown (min) |
| `VITE_FEAR_AND_GREED_INDEX_REFRESH_TIME` | `10` | Fear & Greed indeksi uuendamise cooldown (min) |

Cooldown'id ja sessiooni pikkus on UI jaoks; tegelikku piirangut jõustab backend. Hoia väärtused backendi seadetega kooskõlas.

## Docker

Image ehitatakse kahes etapis: Node 22 teeb `npm run build`, lõplik image sisaldab ainult nginx'i ja valmis `dist/` faile (ei Node'i, lähtekoodi ega `node_modules`'it). nginx töötab ilma root õigusteta pordil `8080`.

### Kohalikult

```bash
docker compose up --build -d     # http://localhost:8080, väärtused failist .env
docker compose logs -f web
docker compose down
```

`npm run dev` ja konteiner kasutavad sama porti — käivita korraga üks või muuda `FRONTEND_PORT`.

### Mida konteiner teeb

* **SPA fallback** — tundmatud teed (nt `/users/1/profile`) tagastavad `index.html`, marsruudi lahendab Vue Router.
* **Vahemälu** — `/assets/*` failidel on nimes sisu räsi, need cache'itakse aastaks (`immutable`). `index.html` on `no-cache`, nii et uus deploy jõuab kasutajani kohe.
* **Turvapäised** — `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`. CSP `connect-src` lubab ainult oma originit ja build'i ajal antud API aadressi. `img-src` lubab lisaks `https://coin-images.coingecko.com`, kust tulevad crypto lehe thumbnailid (backend tagastab CoinGecko pildi-URL-id). Kui backend hakkab pilte mujalt serveerima, tuleb see domeen lisada `docker/nginx/security-headers.inc.template` faili.
* **Health check** — `GET /healthz` → `200 ok` (kasutab Dockeri `HEALTHCHECK`, sobib ka load balancerile / Kubernetes probe'ile).

Konfiguratsioon: `Dockerfile`, `docker/nginx/default.conf.template`, `docker/nginx/security-headers.inc.template`. Mallides olevad `${...}` muutujad asendatakse konteineri käivitumisel.

## Toodangusse viimine

### 1. Üks image keskkonna kohta

Kuna API aadress on bundle'is sees, **ehitatakse iga keskkonna (staging, production) jaoks eraldi image**. Sama image'it ei saa teise keskkonna backendi vastu ümber suunata. Kui `VITE_API_HOST` puudub, build katkeb.

```bash
# .env.prod (gitignore'is, ei lähe repositooriumisse)
VITE_API_PROTOCOL=https
VITE_API_HOST=api.example.com
VITE_API_PORT=443

docker compose --env-file .env.prod up --build -d
```

CI-s ilma compose'ita:

```bash
docker build \
  --build-arg VITE_API_PROTOCOL=https \
  --build-arg VITE_API_HOST=api.example.com \
  --build-arg VITE_API_PORT=443 \
  -t sandbox-frontend:<versioon> .
```

### 2. Kontrollnimekiri enne live'i

* **HTTPS** — konteiner serveerib HTTP-d; TLS lõpetatakse selle ees olevas reverse proxy's / ingress'is / load balanceris. Seal lisa ka `Strict-Transport-Security` päis ja HTTP → HTTPS suunamine.
* **Sama site frontendile ja API-le** — nt `app.example.com` ja `api.example.com`. Backend kasutab `SameSite=lax` cookie'sid; täiesti erinevatel domeenidel brauser neid ristpäringutes ei saada ja sisselogimine ei püsi.
* **Backendi seaded** — `COOKIE_SECURE=true`, `CORS_ORIGINS=https://app.example.com` (täpne origin, mitte `*`).
* **API aadress** — `VITE_API_*` peab olema avalik aadress, mida kasutaja brauser kätte saab, mitte Dockeri sisevõrgu nimi (`app`, `localhost` vms).
* **Saladused** — `.env*` failid ei lähe image'isse (`.dockerignore`) ega git'i (`.gitignore`). Bundle'isse ei tohi sattuda ühtegi võtit.
* **Kontroll pärast deploy'd** — `curl -I https://app.example.com/` näitab turvapäiseid; brauseri konsoolis ei tohi olla CSP ega CORS vigu; login → refresh → logout töötab.

## Autentimine (JWT)

Tokenid hoitakse HTTP-only cookie'des (`withCredentials: true`). Frontend ei loe, salvesta ega logi tokeneid (ei `localStorage`, `sessionStorage` ega Pinia).

**Millal küsitakse uut access tokenit** (`POST /auth/refresh`):

1. **Äpi käivitamisel** — `initalizeAuth()` kutsub `refreshToken()`, et taastada sessioon olemasoleva refresh cookie abil.
2. **API vastab 401-ga** — axios interceptor püüab vea kinni, kutsub `refreshToken()` ja proovib algse päringu uuesti. Samaaegsed 401-d ootavad järjekorras, kuni üks refresh lõpeb. `/login`, `/register`, `/refresh` ja `/logout` päringutel refreshi ei tehta.

**Millal vahetub refresh token:** refresh tokeni rotation toimub backendis iga eduka `/refresh` vastusega. Frontend saadab ainult cookie'd; uut refresh tokenit frontend eraldi ei käsitle.

**Ebaõnnestunud refresh** → logout + suunamine `/login`.

```
login/register → cookies seatud → sessioon käib
       ↓
API 401 või äpi start → POST /refresh → uued cookies → päring uuesti
       ↓
refresh ebaõnnestub → logout → '/login'
```

**Tegevusetuse taimer** (`composables/sessionManager.js`) käivitub login/refreshi järel ja peatub logout'iga.

**Route guard'id** (`main.js`): `requiresAuth`, `requiresAdmin`, `requiresSelfOrAdmin`. Need ainult peidavad lehti — päris õiguste kontroll toimub backendis.

**Jälgitavus:** iga päring saadab `X-Request-ID` ja sessiooni piires sama `X-Correlation-ID`, et frontendi tegevust saaks backendi logidest üles leida.

## Struktuur

```
src/
├── App.vue
├── main.js                  # bootstrap: Pinia, router, i18n, auth init, route guards
├── global.css               # globaalsed CSS muutujad (värvid, fondid)
├── preset.js                # PrimeVue teema
├── assets/                  # staatilised failid (logo, ikoonid, fondid)
├── config/
│   ├── env.js               # VITE_* muutujad (API protokoll, host, port)
│   ├── api.js               # axios kliendid, URL prefiksid, refresh interceptor, tracing päised
│   ├── i18n.js
│   └── variables.json       # avalikud lingid (footer)
├── constants/               # pikkused, rollid, sessioon, enum'id
├── composables/             # sessionManager (tegevusetuse taimer)
├── utils/                   # validation, formatter, imageFile, toast
├── components/              # jagatud UI
│   ├── badges/
│   ├── buttons/
│   ├── forms/               # LoginForm, RegistrationForm
│   ├── layout/              # DefaultLayout, TheHeader, TheFooter
│   ├── modals/
│   └── ui/
├── features/                # domeenipõhised moodulid
│   ├── auth/                # authStore
│   ├── crypto/              # PopularAssetsTable, FearAndGreedIndex
│   └── users/               # userStore, kasutajate nimekiri ja filter
├── locales/                 # tõlked (et, en)
├── router/                  # index.js (ainus route'ide fail), redirect, validation
└── views/                   # lehed (Home, Login, Registration, Users, UserProfile, Crypto, NotFound)

docker/nginx/                # nginx mallid toodangu konteinerile
```

### Conventions

* **Feature owns its domain** — store, domain components, and logic live under `features/<name>/`.
* **Shared UI is cross-cutting** — components used by multiple features go in `components/`.
* **Config is global** — env, API paths, and axios clients live in `config/`. Do not read `import.meta.env` elsewhere.
* **Data flow** — Form (validate, emit) → View (coordinate) → Pinia store (API + state) → `config/api.js`.
* **Router stays central** — `router/index.js`. Per-feature route files can be added later when the app grows.
* **User images go through the backend** — the frontend never talks to object storage directly.

More detailed rules for contributors and AI agents: [AGENTS.md](AGENTS.md).
