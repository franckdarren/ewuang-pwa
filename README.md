# Ewuang PWA

Application web progressive des rôles Client et Boutique d'Ewuang, servie sur `https://app.ewuang.ga`. Plan et état : [`../PLAN_EWUANG_PWA.md`](../PLAN_EWUANG_PWA.md).

## Démarrer en local

```bash
cp .env.example .env.local     # NEXT_PUBLIC_API_URL=http://localhost:3000/api
npm install
npm run dev -- -p 3001
```

Côté `ewuang-web` (port 3000), autoriser l'origine de la PWA : `CORS_ORIGINES=http://localhost:3001` dans `.env.local`, puis redémarrer `next dev`.

Le service worker n'est enregistré qu'en production (`npm run build && npm start`). En `next start` sur `http://localhost`, le cookie de session est `Secure` : Chrome et Firefox l'acceptent sur localhost, Safari non — tester Safari via le déploiement HTTPS.

## Commandes

```bash
npm run dev      # next dev
npm run build    # next build
npm start        # next start
npm run lint     # eslint
```

## Déploiement (Coolify)

- Variables `NEXT_PUBLIC_*` cochées **Available at Buildtime** ; une modification exige un **Redeploy**.
- Domaine `app.ewuang.ga` (enregistrement DNS chez LWS, sans toucher au SPF).
- Côté `ewuang-web` : `CORS_ORIGINES=https://app.ewuang.ga`.
- Supabase Auth → Redirect URLs : ajouter `https://app.ewuang.ga/**`.
