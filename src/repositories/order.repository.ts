import { AppDataSource } from "../data-source.js";
import { Order, OrderStatus } from "../entities/Order.js";
import { BaseRepository } from "../libs/repository.js";

export default class OrderRepository extends BaseRepository<Order> {
  private static instance: OrderRepository;

  public static getInstance(): OrderRepository {
    if (!OrderRepository.instance) {
      OrderRepository.instance = new OrderRepository();
    }
    return OrderRepository.instance;
  }

  constructor() {
    super(AppDataSource.getRepository(Order));
  }

  async findOrderById(id: string): Promise<Order | null> {
    return this.findById(id, { instrument: true, user: true });
  }

  async saveOrder(order: Order): Promise<Order> {
    return this.repository.save(order);
  }

  async findFilledOrdersByUserId(userid: string): Promise<Order[]> {
    const uid = Number(userid);
    return this.findAll(
      { userid: uid, status: "FILLED" as OrderStatus },
      { datetime: "ASC" },
      { instrument: true },
    );
  }

  async findOrdersByUserId(userid: string): Promise<Order[]> {
    return this.findAll(
      { userid: Number(userid) },
      { datetime: "ASC" },
      { instrument: true },
    );
  }
}
