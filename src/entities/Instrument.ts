import { Entity, PrimaryGeneratedColumn, Column, OneToMany, Index } from "typeorm";
import { Order } from "./Order.js";
import { MarketData } from "./MarketData.js";

export enum InstrumentType {
  ACCIONES = "ACCIONES",
  MONEDA = "MONEDA",
}

@Entity("instruments")
@Index("idx_instruments_ticker", ["ticker"])
export class Instrument {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 20 })
  ticker!: string;

  @Column({ type: "varchar", length: 255 })
  name!: string;

  @Column({ type: "varchar", length: 50 })
  type!: InstrumentType;

  @OneToMany(() => Order, (order) => order.instrument)
  orders!: Order[];

  @OneToMany(() => MarketData, (md) => md.instrument)
  marketData!: MarketData[];
}
