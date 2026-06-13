import { Router, type IRouter } from "express";
import healthRouter from "./health";
import productsRouter from "./products";
import featuresRouter from "./features";
import analyticsRouter from "./analytics";
import teamRouter from "./team";
import filtersRouter from "./filters";
import authRouter from "./auth";
import adminRouter from "./admin";
import importsRouter from "./imports";
import exportsRouter from "./exports";
import {
  requireAuth,
  requireRole,
  requirePasswordChangeComplete,
} from "../auth/middleware";

const router: IRouter = Router();

// Public routes
router.use(healthRouter);
router.use(authRouter);

// Authenticated data routes (blocked until any required password change is done)
router.use(requireAuth, requirePasswordChangeComplete, productsRouter);
router.use(requireAuth, requirePasswordChangeComplete, featuresRouter);
router.use(requireAuth, requirePasswordChangeComplete, analyticsRouter);
router.use(requireAuth, requirePasswordChangeComplete, teamRouter);
router.use(requireAuth, requirePasswordChangeComplete, filtersRouter);

// Superadmin-only administration routes
router.use(
  requireAuth,
  requirePasswordChangeComplete,
  requireRole("superadmin"),
  adminRouter
);
router.use(
  requireAuth,
  requirePasswordChangeComplete,
  requireRole("superadmin"),
  importsRouter
);
router.use(
  requireAuth,
  requirePasswordChangeComplete,
  requireRole("superadmin"),
  exportsRouter
);

export default router;
