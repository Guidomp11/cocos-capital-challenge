import { Order, OrderSide, OrderType } from "../entities/Order.js";
import UserRepository from "../repositories/user.repository.js";
import InstrumentRepository from "../repositories/instrument.repository.js";
import OrderRepository from "../repositories/order.repository.js";
import MarketDataRepository from "../repositories/marketdata.repository.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { BadRequestError } from "../errors/BadRequestError.js";
import { Instrument, InstrumentType } from "../entities/Instrument.js";
import { User } from '../entities/User.js';

export interface CreateOrderInput {
  userid: string;
  instrumentid: string;
  side: "BUY" | "SELL" | "CASH_IN" | "CASH_OUT";
  type: "MARKET" | "LIMIT";
  quantity?: number;
  amount?: number;
  price?: number;
}

export interface OrderResultDto {
  id: string;
  instrumentid: string;
  userid: string;
  side: string;
  size: number;
  price: number | null;
  type: string;
  status: string;
  datetime: string;
}

export async function createOrder(
  input: CreateOrderInput,
): Promise<OrderResultDto> {
  const {
    userid,
    instrumentid,
    side,
    type,
    quantity,
    amount,
    price: reqPrice,
  } = input;

  const { user, instrument } =
    await validateUserAndInstrument(userid, instrumentid);

  if (side === "CASH_IN" || side === "CASH_OUT") {
    return createCashTransferOrder(
      user,
      instrument,
      side,
      quantity,
      amount,
    );
  }

  if (instrument.type === InstrumentType.MONEDA) {
    throw new BadRequestError(
      "No se pueden enviar órdenes sobre MONEDA.",
    );
  }

  try {
    const price = await resolvePrice(type, reqPrice, String(instrument.id));
    const size = resolveSize(quantity, amount, price);
    if (size <= 0) {
      throw new Error("INVALID_SIZE");
    }

    await validateOrderFunds(userid, instrumentid, side, size, price);

    const status = type === "MARKET" ? "FILLED" : "NEW";

    const order = await OrderRepository.getInstance().create({
      instrumentid: instrument.id,
      userid: user.id,
      side,
      size: String(size),
      price: String(price),
      type,
      status,
      datetime: new Date(),
    });

    return mapToDto(order);

  } catch {
    return createRejectedOrder(
      user,
      instrument,
      side,
      String(quantity ?? amount ?? 0),
      reqPrice ? String(reqPrice) : null,
      type,
    );
  }
}

export async function cancelOrder(
  orderId: string,
  userid: string,
): Promise<OrderResultDto | null> {
  const order = await OrderRepository.getInstance().findOrderById(orderId);
  if ((!order || String(order.userid) !== userid) || order.status !== "NEW") {
    throw new NotFoundError(
      "Orden no encontrada, no pertenece al usuario o no está en estado NEW",
    );
  }

  order.status = "CANCELLED";
  const saved = await OrderRepository.getInstance().saveOrder(order);
  return mapToDto(saved);
}

async function getCashAndPositions(userid: string): Promise<{
  availableCash: number;
  positionByInstrument: Map<string, number>;
}> {
  const cashInstrument =
    await InstrumentRepository.getInstance().findCashInstrument();
  if (!cashInstrument) throw new Error("Instrumento MONEDA no encontrado.");
  const filledOrders =
    await OrderRepository.getInstance().findFilledOrdersByUserId(userid);
  let availableCash = 0;
  const positionByInstrument = new Map<string, number>();

  for (const order of filledOrders) {
    const size = Number(order.size);
    const price = order.price ? Number(order.price) : 0;
    if (order.instrument.type === InstrumentType.MONEDA) {
      if (order.side === "CASH_IN") availableCash += size;
      else if (order.side === "CASH_OUT") availableCash -= size;
      continue;
    }
    const id = String(order.instrumentid);
    const current = positionByInstrument.get(id) ?? 0;
    if (order.side === "BUY") positionByInstrument.set(id, current + size);
    else if (order.side === "SELL")
      positionByInstrument.set(id, current - size);
  }

  return { availableCash, positionByInstrument };
}

async function validateUserAndInstrument(userid: string, instrumentid: string): Promise<{ user: User, instrument: Instrument }> {
  const user = await UserRepository.getInstance().findUserById(userid);
  if (!user) throw new NotFoundError("Usuario no encontrado.");

  const instrument =
    await InstrumentRepository.getInstance().findInstrumentById(instrumentid);
  if (!instrument) throw new NotFoundError("Instrumento no encontrado.");

  return { user, instrument };
}

async function resolvePrice(
  type: OrderType,
  reqPrice: number | undefined,
  instrumentid: string,
): Promise<number> {
  if (type === "LIMIT") {
    if (!reqPrice || reqPrice <= 0) {
      throw new Error("INVALID_LIMIT_PRICE");
    }
    return reqPrice;
  }

  const marketData =
    await MarketDataRepository.getInstance()
      .findLatestMarketDataByInstrumentId(instrumentid);

  const marketPrice = marketData ? Number(marketData.close) : 0;

  if (marketPrice <= 0) {
    throw new Error("INVALID_MARKET_PRICE");
  }

  return marketPrice;
}

function resolveSize(
  quantity: number | undefined,
  amount: number | undefined,
  price: number,
): number {
  if (quantity && quantity > 0) {
    return Math.floor(quantity);
  }

  if (amount && amount > 0) {
    return Math.floor(amount / price);
  }

  return 0;
}

async function validateOrderFunds(
  userid: string,
  instrumentid: string,
  side: OrderSide,
  size: number,
  price: number,
) {
  const { availableCash, positionByInstrument } =
    await getCashAndPositions(userid);

  const position = positionByInstrument.get(instrumentid) ?? 0;
  if (side === "BUY") {
    if (size * price > availableCash) {
      throw new Error("INSUFFICIENT_FUNDS");
    }
  } else {
    if (size > position) {
      throw new Error("INSUFFICIENT_POSITION");
    }
  }
}

async function createCashTransferOrder(
  user: User,
  instrument: Instrument,
  side: "CASH_IN" | "CASH_OUT",
  quantity?: number,
  amount?: number,
): Promise<OrderResultDto> {
  if (instrument.type !== InstrumentType.MONEDA) {
    throw new BadRequestError(
      "CASH_IN y CASH_OUT solo pueden enviarse sobre el instrumento de tipo MONEDA (cash).",
    );
  }

  const size =
    quantity != null && quantity > 0
      ? Math.floor(quantity)
      : amount != null && amount > 0
        ? Math.floor(amount)
        : 0;

  if (size <= 0) {
    return createRejectedOrder(user, instrument, side, "0", null, "MARKET");
  }

  if (side === "CASH_OUT") {
    const { availableCash } = await getCashAndPositions(String(user.id));
    if (size > availableCash) {
      return createRejectedOrder(
        user,
        instrument,
        side,
        String(size),
        null,
        "MARKET",
      );
    }
  }

  const order = await OrderRepository.getInstance().create({
    instrumentid: instrument.id,
    userid: user.id,
    side,
    size: String(size),
    price: null,
    type: "MARKET",
    status: "FILLED",
    datetime: new Date(),
  });
  return mapToDto(order);
}

async function createRejectedOrder(
  user: User,
  instrument: Instrument,
  side: "BUY" | "SELL" | "CASH_IN" | "CASH_OUT",
  size: string,
  price: string | null,
  type: "MARKET" | "LIMIT",
): Promise<OrderResultDto> {
  const order = await OrderRepository.getInstance().create({
    instrumentid: instrument.id,
    userid: user.id,
    side,
    size: String(size),
    price: price != null ? String(price) : null,
    type,
    status: "REJECTED",
    datetime: new Date(),
  });
  return mapToDto(order);
}

function mapToDto(order: Order): OrderResultDto {
  return {
    id: String(order.id),
    instrumentid: String(order.instrumentid),
    userid: String(order.userid),
    side: order.side,
    size: Number(order.size),
    price: order.price != null ? Number(order.price) : null,
    type: order.type,
    status: order.status,
    datetime: order.datetime.toISOString(),
  };
}
