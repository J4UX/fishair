This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome.

## Map prototype data

The upgraded map page uses a generated searchable index in `public/data/waterbodies.json`.
It contains named polish waterbodies with demo bite chances and species assignments.

- Rebuild the index from an Overpass export:
  `npm run build:map-index -- path/to/poland-waterbodies.json`
- Seed matching demo records into Payload:
  `npm run seed:map`

The map renders Carto and OpenStreetMap data. Keep the map attribution visible when embedding it elsewhere.

## Delivery checklists

The 2026 revamp and map upgrade checklists live in [`checklists/`](./checklists).
Start with [`checklists/TASK_CHECKLIST.md`](./checklists/TASK_CHECKLIST.md).

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
