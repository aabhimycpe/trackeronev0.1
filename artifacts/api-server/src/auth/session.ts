import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "@workspace/db";
import type { Express, RequestHandler } from "express";

declare module "express-session" {
  interface SessionData {
    userId?: number;
  }
}

const DEV_SESSION_SECRET = "assureone-dev-session-secret-change-me";

export function configureSession(app: Express): void {
  const isProduction = process.env.NODE_ENV === "production";
  const secret = process.env.SESSION_SECRET ?? DEV_SESSION_SECRET;

  if (!process.env.SESSION_SECRET && isProduction) {
    throw new Error("SESSION_SECRET must be set in production.");
  }

  const PgStore = connectPgSimple(session);

  app.set("trust proxy", 1);

  const middleware: RequestHandler = session({
    name: "assureone.sid",
    store: new PgStore({ pool, tableName: "session", createTableIfMissing: false }),
    secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  });

  app.use(middleware);
}
