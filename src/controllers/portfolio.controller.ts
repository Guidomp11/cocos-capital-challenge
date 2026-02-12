import { Request, Response } from "express";
import { getPortfolio } from "../services/portfolio.service.js";
import { BadRequestError } from "../errors/BadRequestError.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { STATUS } from '../constants/http-status.js';

export async function getPortfolioHandler(req: Request, res: Response): Promise<void> {
  const userid = req.params.userid;
  if (!userid) {
    throw new BadRequestError("userid es requerido");
  }
  const portfolio = await getPortfolio(userid);
  if (!portfolio) {
    throw new NotFoundError("Usuario no encontrado");
  }
  res.status(STATUS.OK).json(portfolio);
}
