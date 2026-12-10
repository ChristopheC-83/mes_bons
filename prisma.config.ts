import "dotenv/config";
import { defineConfig } from "prisma/config";

const localPlaceholderUrl =
  "postgresql://mes_bons:mes_bons@localhost:5432/mes_bons";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? localPlaceholderUrl,
  },
});
