# Banh Bot Loc Hue — Server

Node.js + Express + TypeScript backend, with Prisma ORM and PostgreSQL.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure your database connection in [.env](.env):
   ```
   DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/banhbotloc?schema=public"
   ```

3. Generate the Prisma client and run the initial migration:
   ```bash
   npm run prisma:migrate -- --name init
   ```

4. Seed the menu data:
   ```bash
   npm run seed
   ```

5. Start the dev server:
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:4000` (health check at `/api/health`).

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Run Express in watch mode via `ts-node-dev` |
| `npm run build` | Generate Prisma client & compile TypeScript to `dist/` |
| `npm start` | Run compiled server from `dist/` |
| `npm run prisma:migrate` | Apply Prisma migrations (dev) |
| `npm run prisma:generate` | Regenerate the Prisma client |
| `npm run seed` | Seed the initial menu |
