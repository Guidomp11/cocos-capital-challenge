import { In } from "typeorm";
import { AppDataSource } from "../data-source.js";
import { Instrument, InstrumentType } from "../entities/Instrument.js";
import { BaseRepository } from "../libs/repository.js";

export default class InstrumentRepository extends BaseRepository<Instrument> {
  private static instance: InstrumentRepository;

  public static getInstance(): InstrumentRepository {
    if (!InstrumentRepository.instance) {
      InstrumentRepository.instance = new InstrumentRepository();
    }
    return InstrumentRepository.instance;
  }

  constructor() {
    super(AppDataSource.getRepository(Instrument));
  }

  async findInstrumentById(id: string): Promise<Instrument | null> {
    return this.findById(id);
  }

  async findInstrumentByTicker(ticker: string): Promise<Instrument | null> {
    return this.findBy({ ticker });
  }

  async findCashInstrument(): Promise<Instrument | null> {
    return this.findBy({ type: InstrumentType.MONEDA });
  }

  async searchInstruments(query: string): Promise<Instrument[]> {
    const q = `%${query.trim()}%`;
    return this.repository
      .createQueryBuilder("instrument")
      .where("instrument.ticker ILIKE :q OR instrument.name ILIKE :q", { q })
      .orderBy("instrument.ticker", "ASC")
      .getMany();
  }

  async findInstrumentsByIds(ids: string[]): Promise<Instrument[]> {
    if (ids.length === 0) return [];
    return this.repository.find({
      where: { id: In(ids.map(Number)) },
    });
  }
}
