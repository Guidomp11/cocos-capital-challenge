import { z } from "zod";

export const createOrderSchema = z.object({
  userid: z.string().min(1),
  instrumentid: z.string().min(1),
  side: z.enum(["BUY", "SELL", "CASH_IN", "CASH_OUT"]),
  type: z.enum(["MARKET", "LIMIT"]),
  quantity: z.number().positive().optional(),
  amount: z.number().positive().optional(),
  price: z.number().positive().optional(),
});
