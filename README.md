# KreditProfi Deutschland — Frontend

> Site web professionnel pour une plateforme de crédit en ligne.  
> Responsive · PWA · SEO · BaFin-régulé (mention)

---

## 📋 Structure des fichiers

```
frontend/
├── index.html               → Page d'accueil
├── simulation.html          → Simulateur de crédit interactif
├── leistungen.html          → Nos produits (5 types de crédits)
├── beantragen.html          → Formulaire de demande (wizard 5 étapes)
├── ueber-uns.html           → À propos
├── kontakt.html             → Contact + formulaire
├── login.html               → Connexion client/admin
├── mein-konto.html          → Espace client (dashboard)
├── admin.html               → Panel administrateur
├── reset-password.html      → Réinitialisation de mot de passe
├── agb.html                 → CGU
├── datenschutz.html         → Politique de confidentialité (RGPD)
├── impressum.html           → Mentions légales
├── cookie-richtlinie.html   → Politique cookies
├── 404.html                 → Page d'erreur
├── offline.html             → Page hors-ligne (PWA)
├── sw.js                    → Service Worker (cache, offline)
├── manifest.json            → PWA Manifest
├── sitemap.xml              → Sitemap SEO
├── robots.txt               → Directives robots
├── favicon.svg              → Logo SVG
├── assets/
│   ├── css/
│   │   ├── main.css         → Variables CSS, typographie, base
│   │   ├── components.css   → Composants UI
│   │   ├── layout.css       → Mise en page, grilles
│   │   ├── animations.css   → Animations et transitions
│   │   ├── responsive.css   → Media queries (320px → 1600px+)
│   │   ├── loader.css       → Page loader
│   │   └── cookie-consent.css → Bannière cookies
│   └── js/
│       ├── config.js        → Configuration API (URL backend)
│       ├── api.js           → Appels API centralisés
│       ├── auth.js          → Gestion authentification JWT
│       ├── ui.js            → Header, menu mobile, scroll
│       ├── animations.js    → Scroll animations, compteurs
│       ├── loader.js        → Page loader
│       ├── cookie-consent.js → Gestion cookies RGPD
│       ├── simulator.js     → Logique simulateur de crédit
│       ├── wizard.js        → Wizard formulaire demande
│       └── client.js        → Dashboard client
│       └── admin.js         → Panel admin
```

---

## ⚙️ Configuration

### URL du backend

Éditer `assets/js/config.js` :

```javascript
window.KP_CONFIG = {
  API_BASE: 'https://votre-service.onrender.com/api'
};
```

En développement local :
```javascript
window.KP_CONFIG = {
  API_BASE: 'http://localhost:5000/api'
};
```

---

## 🚀 Déploiement

Le frontend est **servi directement par le backend Express** (dossier statique).  
Aucun déploiement séparé n'est nécessaire.

### Étapes :
1. Copier le dossier `frontend/` dans le dossier racine du backend
2. Déployer le backend sur Render (voir `README.md` du backend)
3. Le backend sert automatiquement le frontend via `express.static`

---

## 🌐 Pages et accès

| Page | Accès | Description |
|------|-------|-------------|
| `/` ou `/index.html` | Public | Page d'accueil |
| `/simulation.html` | Public | Simulateur |
| `/leistungen.html` | Public | Produits |
| `/beantragen.html` | Public | Demande de crédit |
| `/ueber-uns.html` | Public | À propos |
| `/kontakt.html` | Public | Contact |
| `/login.html` | Public | Connexion |
| `/reset-password.html` | Public (lien email) | Reset mot de passe |
| `/mein-konto.html` | Client connecté | Espace client |
| `/admin.html` | Admin uniquement | Panel admin |

---

## 📱 PWA — Progressive Web App

Le site est installable sur mobile :

- **Service Worker** (`sw.js`) : 3 stratégies de cache
  - Cache-first : CSS, JS, fonts
  - Stale-while-revalidate : pages HTML
  - Network-first : appels API
- **Offline** : page `offline.html` avec détection automatique du retour en ligne
- **Manifest** : 3 raccourcis (Kreditrechner, Beantragen, Mein Konto)

---

## 🔍 SEO

- Meta `title`, `description`, `canonical` sur toutes les pages
- Open Graph (Facebook/LinkedIn) + Twitter Cards
- `robots: noindex` sur admin, mein-konto, login, pages légales
- JSON-LD Schema.org : `FinancialService` + `Organization` (index.html), `LocalBusiness` (kontakt.html)
- `sitemap.xml` complet avec `<lastmod>`
- `robots.txt` avec Disallow sur pages privées

---

## 📐 Responsive

Breakpoints couverts :
- `1600px+` — Très grands écrans
- `1400px` — Grands écrans
- `1200px` — Desktop standard
- `1024px` — Tablettes paysage
- `900px` — Tablettes portrait
- `768px` — Mobiles larges
- `640px` — Mobiles
- `480px` — Petits mobiles
- `375px` — iPhone SE / petits Android
- `320px` — Très petits écrans

---

## 🎨 Design System

| Variable | Valeur |
|----------|--------|
| `--color-dark` | `#0B1D3A` (fond principal) |
| `--color-accent` | `#1E3A8A` (bleu accent) |
| `--color-secondary` | `#D4A843` (or — CTA) |
| `--font-heading` | Cormorant Garamond (serif) |
| `--font-body` | Plus Jakarta Sans (sans-serif) |

