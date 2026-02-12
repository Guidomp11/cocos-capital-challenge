import { Request, Response } from "express";
import { createOrder, cancelOrder } from "../services/order.service.js";
import { BadRequestError } from "../errors/BadRequestError.js";
import { createOrderSchema } from '../schemas/order.schema.js';
import { STATUS } from '../constants/http-status.js';

export async function createOrderHandler(req: Request, res: Response): Promise<void> {
  const parsedBody = createOrderSchema.safeParse(req.body);
  if (!parsedBody.success) {
    throw new BadRequestError(
      "Faltan campos requeridos: userid, instrumentid, side, type"
    );
  }

  const result = await createOrder(parsedBody.data);
  res.status(STATUS.CREATED).json(result);
}

export async function cancelOrderHandler(req: Request, res: Response): Promise<void> {
  const orderId = req.params.orderId;
  const userid = req.body?.userid as string;
  if (!orderId || !userid) {
    throw new BadRequestError("orderId y userid son requeridos");
  }

  const result = await cancelOrder(orderId, userid);
  res.status(STATUS.OK).json(result);
}
