import { Request, Response } from "express";
import { searchAssets } from "../services/instruments.service.js";
import { STATUS } from '../constants/http-status.js';

export async function searchInstrumentsHandler(req: Request, res: Response): Promise<void> {
  const query = (req.query.q as string) ?? (req.query.query as string) ?? "";
  const results = await searchAssets(query);
  res.status(STATUS.OK).json({ instruments: results });
}
