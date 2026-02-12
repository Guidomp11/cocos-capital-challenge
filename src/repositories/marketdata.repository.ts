import { In } from "typeorm";
import { AppDataSource } from "../data-source.js";
import { MarketData } from "../entities/MarketData.js";
import { BaseRepository } from "../libs/repository.js";

export default class MarketDataRepository extends BaseRepository<MarketData> {
  private static instance: MarketDataRepository;

  public static getInstance(): MarketDataRepository {
    if (!MarketDataRepository.instance) {
      MarketDataRepository.instance = new MarketDataRepository();
    }
    return MarketDataRepository.instance;
  }

  constructor() {
    super(AppDataSource.getRepository(MarketData));
  }

  async findLatestMarketDataByInstrumentId(
    instrumentid: string,
  ): Promise<MarketData | null> {
    return this.findBy(
      { instrumentid: Number(instrumentid) },
      { date: "DESC" },
    );
  }

  async findLatestMarketDataByInstrumentIds(
    instrumentids: string[],
  ): Promise<MarketData[]> {
    if (instrumentids.length === 0) return [];
    const ids = instrumentids.map(Number);
    const all = await this.findAll(
      { instrumentid: In(ids) },
      { date: "DESC" },
    );
    const seen = new Set<number>();
    return all.filter((md) => {
      if (seen.has(md.instrumentid)) return false;
      seen.add(md.instrumentid);
      return true;
    });
  }
}