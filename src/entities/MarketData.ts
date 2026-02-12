import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index } from "typeorm";
import { Instrument } from "./Instrument.js";

@Entity("marketdata")
@Index("idx_marketdata_instrument_date", ["instrumentid", "date"])
export class MarketData {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column("int")
  instrumentid!: number;

  @Column("decimal", { precision: 20, scale: 6 })
  high!: string;

  @Column("decimal", { precision: 20, scale: 6 })
  low!: string;

  @Column("decimal", { precision: 20, scale: 6 })
  open!: string;

  @Column("decimal", { precision: 20, scale: 6 })
  close!: string;

  @Column("decimal", { precision: 20, scale: 6 })
  previousclose!: string;

  @Column({ type: "date" })
  date!: Date;

  @ManyToOne(() => Instrument, (inst) => inst.marketData, { onDelete: "CASCADE" })
  @JoinColumn({ name: "instrumentid" })
  instrument!: Instrument;
}
