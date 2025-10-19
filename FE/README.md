This is a Next.js App Router project with Tailwind CSS, axios, and shadcn/ui.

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

You can start editing the page by modifying `src/app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Tech

- Next.js App Router
- Tailwind CSS v4
- axios HTTP client
- shadcn/ui components (custom Button scaffolded)

## Notes

- Set `NEXT_PUBLIC_API_BASE_URL` in `.env.local` for `src/lib/axios.ts` if needed.
