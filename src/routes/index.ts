import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPortfolioHandler } from "../controllers/portfolio.controller.js";
import { searchInstrumentsHandler } from "../controllers/instruments.controller.js";
import {
  createOrderHandler,
  cancelOrderHandler,
} from "../controllers/order.controller.js";

const router = Router();

router.get("/health", (_req, res) => res.json({ status: "ok" }));

router.get("/users/:userid/portfolio", asyncHandler(getPortfolioHandler));
router.get("/instruments/search", asyncHandler(searchInstrumentsHandler));
router.post("/orders", asyncHandler(createOrderHandler));
router.patch("/orders/:orderId/cancel", asyncHandler(cancelOrderHandler));

export default router;
