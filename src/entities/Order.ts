import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index } from "typeorm";
import { User } from "./User.js";
import { Instrument } from "./Instrument.js";

export type OrderSide = "BUY" | "SELL" | "CASH_IN" | "CASH_OUT";
export type OrderType = "MARKET" | "LIMIT";
export type OrderStatus = "NEW" | "FILLED" | "REJECTED" | "CANCELLED";

@Entity("orders")
@Index("idx_orders_user_status_datetime", ["userid", "status", "datetime"])
export class Order {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column("int")
  instrumentid!: number;

  @Column("int")
  userid!: number;

  @Column({ type: "varchar" })
  side!: OrderSide;

  /** Cantidad de acciones (o monto en pesos para CASH_IN/CASH_OUT). */
  @Column("decimal", { precision: 20, scale: 6 })
  size!: string;

  /** Precio por unidad (null en CASH_IN/CASH_OUT si no aplica). */
  @Column("decimal", { precision: 20, scale: 6, nullable: true })
  price!: string | null;

  @Column({ type: "varchar" })
  type!: OrderType;

  @Column({ type: "varchar" })
  status!: OrderStatus;

  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  datetime!: Date;

  @ManyToOne(() => Instrument, (inst) => inst.orders, { onDelete: "CASCADE" })
  @JoinColumn({ name: "instrumentid" })
  instrument!: Instrument;

  @ManyToOne(() => User, (user) => user.orders, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userid" })
  user!: User;
}
