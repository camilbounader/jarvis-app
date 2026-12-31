This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Accès

L'application est protégée par un mot de passe commun à la maison. Définis la variable d'environnement `JARVIS_PASSWORD` (12 caractères minimum) dans Vercel, puis redéploie. Sans elle, l'application reste verrouillée. Changer le mot de passe déconnecte tous les appareils.

Autres variables, facultatives :

- `GEMINI_PLAFOND` : dépense Gemini au plus par mois, en dollars (5 par défaut). `GEMINI_MODEL` : modèle à essayer en premier.
- `NEBULEUSE_CLE` : même valeur que dans SCI Bounader. Ouvre `/api/depot` (recevoir un papier ou un contrat) et `/api/resume` (tâches de Camil, une fois le grand tri fini). Sans elle, les deux sont fermés.

Les papiers et les contrats sont dans la base (`lib/coffre.js`), jamais sur un lien public. Un contrat ne contient jamais la part ni le budget d'une personne.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
