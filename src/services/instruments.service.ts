import InstrumentRepository from "../repositories/instrument.repository.js";

export interface InstrumentSearchDto {
  id: string;
  ticker: string;
  name: string;
  type: string;
}

export async function searchAssets(query: string): Promise<InstrumentSearchDto[]> {
  const trimmed = query?.trim() ?? "";
  if (!trimmed) return [];
  const list = await InstrumentRepository.getInstance().searchInstruments(trimmed);
  return list.map((i) => ({
    id: String(i.id),
    ticker: i.ticker,
    name: i.name,
    type: i.type,
  }));
}
