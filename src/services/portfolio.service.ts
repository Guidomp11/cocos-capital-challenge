import UserRepository from "../repositories/user.repository.js";
import InstrumentRepository from "../repositories/instrument.repository.js";
import OrderRepository from "../repositories/order.repository.js";
import MarketDataRepository from "../repositories/marketdata.repository.js";
import { Instrument, InstrumentType } from "../entities/Instrument.js";
import { NotFoundError } from "../errors/NotFoundError.js";

export interface PositionDto {
  instrumentid: string;
  ticker: string;
  name: string;
  quantity: number;
  totalValue: number;
  totalReturnPercent: number;
}

export interface PortfolioDto {
  totalValue: number;
  availableCash: number;
  positions: PositionDto[];
}

export async function getPortfolio(
  userid: string,
): Promise<PortfolioDto | null> {
  const user = await UserRepository.getInstance().findUserById(userid);
  if (!user) {
    throw new NotFoundError("Usuario no encontrado");
  }

  const cashInstrument =
    await InstrumentRepository.getInstance().findCashInstrument();
  if (!cashInstrument) {
    throw new NotFoundError(
      "Instrumento de cash (MONEDA) no encontrado en la base de datos.",
    );
  }

  const filledOrders =
    await OrderRepository.getInstance().findFilledOrdersByUserId(userid);
  let availableCash = 0;
  const positionByInstrument: Map<
    number,
    { quantity: number; costBasis: number; instrument: Instrument }
  > = new Map();

  for (const order of filledOrders) {
    const size = Number(order.size);
    const price = order.price ? Number(order.price) : 0;
    const isCash = order.instrument.type === InstrumentType.MONEDA;
    const isStock = order.instrument.type === InstrumentType.ACCIONES;

    if (isCash) {
      if (order.side === "CASH_IN") availableCash += size;
      else if (order.side === "CASH_OUT") availableCash -= size;
      continue;
    }

    const id = order.instrumentid;

    if (isStock) {
      if (!positionByInstrument.has(id)) {
        positionByInstrument.set(id, {
          quantity: 0,
          costBasis: 0,
          instrument: order.instrument,
        });
      }

      const pos = positionByInstrument.get(id)!;

      if (order.side === "BUY") {
        pos.quantity += size;
        pos.costBasis += size * price;
        availableCash -= size * price;
      } else if (order.side === "SELL") {
        const avgCost = pos.quantity > 0 ? pos.costBasis / pos.quantity : 0;
        pos.quantity -= size;
        pos.costBasis -= avgCost * size;
        availableCash += size * price;
      }
    }
  }

  const instrumentids = Array.from(positionByInstrument.keys())
    .filter((id) => positionByInstrument.get(id)!.quantity > 0)
    .map(String);
  const latestPrices =
    await MarketDataRepository.getInstance().findLatestMarketDataByInstrumentIds(
      instrumentids,
    );
  const priceByInstrumentId = new Map(
    latestPrices.map((md) => [md.instrumentid, Number(md.close)]),
  );

  const positions: PositionDto[] = [];
  let totalPositionsValue = 0;

  for (const [instrumentid, pos] of positionByInstrument) {
    if (pos.quantity <= 0) continue;
    const marketPrice = priceByInstrumentId.get(instrumentid) ?? 0;
    const totalValue = pos.quantity * marketPrice;
    totalPositionsValue += totalValue;
    const totalReturnPercent =
      pos.costBasis !== 0
        ? ((totalValue - pos.costBasis) / pos.costBasis) * 100
        : 0;

    positions.push({
      instrumentid: String(instrumentid),
      ticker: pos.instrument.ticker,
      name: pos.instrument.name,
      quantity: Math.floor(pos.quantity),
      totalValue: Math.round(totalValue * 100) / 100,
      totalReturnPercent: Math.round(totalReturnPercent * 100) / 100,
    });
  }

  const totalValue = availableCash + totalPositionsValue;

  return {
    totalValue: Math.round(totalValue * 100) / 100,
    availableCash: Math.round(availableCash * 100) / 100,
    positions,
  };
}
