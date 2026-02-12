import "reflect-metadata";
import { DataSource } from "typeorm";
import { env } from "./config/env.js";
import { User, Instrument, Order, MarketData } from "./entities/index.js";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: env.DATABASE_URL,
  synchronize: false,
  logging: env.NODE_ENV === "development",
  entities: [User, Instrument, Order, MarketData],
  migrations:
    env.NODE_ENV === "test"
      ? []
      : env.NODE_ENV === "development"
        ? ["src/migrations/*.js"]
        : ["dist/migrations/*.js"],
  subscribers: [],
});