import "reflect-metadata";
import request from "supertest";
import { createApp } from "../app.js";
import { AppDataSource } from "../data-source.js";
import InstrumentRepository from "../repositories/instrument.repository.js";
import { createOrder } from "../services/order.service.js";
import UserRepository from '../repositories/user.repository.js';
import OrderRepository from '../repositories/order.repository.js';

jest.mock("../config/env.js", () => ({
  env: {
    get DATABASE_URL() {
      return (
        process.env.DATABASE_URL ??
        "postgres://cocos:secret@localhost:5432/cocos"
      );
    },
    NODE_ENV: "test",
    PORT: 3000,
  },
}));

describe("Order service", () => {
  let app: ReturnType<typeof createApp>;
  let DS: typeof AppDataSource;

  beforeAll(async () => {
    DS = await AppDataSource.initialize();
    app = createApp();
  });

  afterAll(async () => {
    await AppDataSource.destroy();
  });

  describe("POST /api/orders - createOrder", () => {
    let moneyIntrsumentId: string;
    beforeEach(async () => {
      moneyIntrsumentId = await InstrumentRepository.getInstance()
        .findCashInstrument()
        .then((inst: any) => String(inst.id));
    });

    it("should return 400 status code for order with wrong body", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({
          instrumentid: "some-id",
          side: "BUY",
          type: "MARKET",
          quantity: 1,
        })
        .expect(400);
      expect(res.body.error).toContain("userid");
    });

    it("should return 404 status code for order with unknown userid", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({
          userid: "1111",
          instrumentid: "1",
          side: "BUY",
          type: "MARKET",
          quantity: 1,
        })
        .expect(404);
      expect(res.body.error).toContain("Usuario no encontrado.");
    });

    it("should return 404 status code for order with unknown instrumentid", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({
          userid: "1",
          instrumentid: "11111111",
          side: "BUY",
          type: "MARKET",
          quantity: 1,
        })
        .expect(404);
      expect(res.body.error).toContain("Instrumento no encontrado.");
    });

    it("should return 400 status code for orders for intruments of type MONEDA", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({
          userid: "1",
          instrumentid: moneyIntrsumentId,
          side: "BUY",
          type: "MARKET",
          quantity: 1,
        })
        .expect(400);
      expect(res.body.error).toContain(
        "No se pueden enviar órdenes sobre MONEDA.",
      );
    });

    describe("should create Cash Transfer orders", () => {
      it("should create CASH_IN order", async () => {
        const res = await request(app)
          .post("/api/orders")
          .send({
            userid: "3",
            instrumentid: String(moneyIntrsumentId),
            side: "CASH_IN",
            type: "MARKET",
            amount: 1000,
          })
          .expect(201);
        expect(res.body.status).toBe("FILLED");
        expect(res.body.side).toBe("CASH_IN");

        const userOrders = await DS.getRepository("Order").find({
          where: { userid: 3, side: "CASH_IN" },
        });
        expect(userOrders.length).toBeGreaterThan(0);
      });

      it("should create CASH_OUT order", async () => {
        const res = await request(app)
          .post("/api/orders")
          .send({
            userid: "3",
            instrumentid: String(moneyIntrsumentId),
            side: "CASH_OUT",
            type: "MARKET",
            amount: 1000,
          })
          .expect(201);
        expect(res.body.status).toBe("FILLED");
        expect(res.body.side).toBe("CASH_OUT");

        const userOrders = await DS.getRepository("Order").find({
          where: { userid: 3, side: "CASH_OUT" },
        });
        expect(userOrders.length).toBeGreaterThan(0);
      });

      it("should fail CASH_OUT order because of insufficient funds", async () => {
        const res = await request(app)
          .post("/api/orders")
          .send({
            userid: "3",
            instrumentid: String(moneyIntrsumentId),
            side: "CASH_OUT",
            type: "MARKET",
            amount: 25000000,
          })
          .expect(201);
        expect(res.body.status).toBe("REJECTED");
        expect(res.body.side).toBe("CASH_OUT");
      });
    });

    describe("should create regular orders", () => {
      let moneyIntrsumentId: string;

      beforeAll(async () => {
        moneyIntrsumentId = await InstrumentRepository.getInstance()
          .findCashInstrument()
          .then((inst: any) => String(inst.id));

        await createOrder({
          userid: "2",
          instrumentid: moneyIntrsumentId,
          side: "CASH_IN",
          type: "MARKET",
          amount: 999999,
        });
      });

      it("should create FILLED BUY order with quantity", async () => {
        const res = await request(app)
          .post("/api/orders")
          .send({
            userid: "2",
            instrumentid: "2",
            side: "BUY",
            type: "MARKET",
            quantity: 100,
          })
          .expect(201);
        expect(res.body.status).toBe("FILLED");
        expect(res.body.side).toBe("BUY");
        const userOrders = await DS.getRepository("Order").find({
          where: { userid: 2, side: "BUY" },
        });
        expect(userOrders.length).toBeGreaterThan(0);
      });

      it("should create FILLED SELL order with amount", async () => {
        const res = await request(app)
          .post("/api/orders")
          .send({
            userid: "2",
            instrumentid: "2",
            side: "SELL",
            type: "MARKET",
            amount: 2000,
          })
          .expect(201);
        expect(res.body.status).toBe("FILLED");
        expect(res.body.side).toBe("SELL");
        const userOrders = await DS.getRepository("Order").find({
          where: { userid: 2, side: "SELL" },
        });
        expect(userOrders.length).toBeGreaterThan(0);
      });

      it("should create NEW order with price", async () => {
        const res = await request(app)
          .post("/api/orders")
          .send({
            userid: "2",
            instrumentid: "2",
            side: "BUY",
            type: "LIMIT",
            price: 100,
            quantity: 100,
          })
          .expect(201);
        expect(res.body.status).toBe("NEW");
        expect(res.body.side).toBe("BUY");
        expect(res.body.price).toBe(100);
      });

      it("should create NEW order with amount", async () => {
        const res = await request(app)
          .post("/api/orders")
          .send({
            userid: "2",
            instrumentid: "2",
            side: "SELL",
            type: "LIMIT",
            price: 100,
            amount: 1000,
          })
          .expect(201);
        expect(res.body.status).toBe("NEW");
        expect(res.body.side).toBe("SELL");
        expect(res.body.price).toBe(100);
      });

      it("should create rejected order with zero quantity", async () => {
        const fakeUser = await UserRepository.getInstance().create({
          email: "fake@email.com",
          accountnumber: "10005",
        });
        const res = await request(app)
          .post("/api/orders")
          .send({
            userid: String(fakeUser.id),
            instrumentid: "2",
            side: "BUY",
            type: "MARKET",
            quantity: 1,
          })
          .expect(201);
        expect(res.body.status).toBe("REJECTED");
        expect(res.body.side).toBe("BUY");
      });

      it("should create rejected order with zero amount", async () => {
        const res = await request(app)
          .post("/api/orders")
          .send({
            userid: "2",
            instrumentid: "2",
            side: "SELL",
            type: "MARKET",
            amount: 1,
          })
          .expect(201);
        expect(res.body.status).toBe("REJECTED");
        expect(res.body.side).toBe("SELL");
      });
    });

    describe("PATCH /api/orders/:orderId/cancel - cancelOrder", () => {
      it("should cancel an existing order with status NEW", async () => {
        const createRes = await request(app)
          .post("/api/orders")
          .send({
            userid: "2",
            instrumentid: "2",
            side: "BUY",
            type: "LIMIT",
            price: 100,
            quantity: 100,
          })
          .expect(201);
        const orderId = createRes.body.id;
        const cancelRes = await request(app)
          .patch(`/api/orders/${orderId}/cancel`)
          .send({ userid: "2" })
          .expect(200);
        expect(cancelRes.body.status).toBe("CANCELLED");
      });

      it("should return 404 when trying to cancel a non-existing order", async () => {
        const res = await request(app)
          .patch(`/api/orders/999/cancel`)
          .send({ userid: "2" })
          .expect(404);
        expect(res.body.error).toContain("Orden no encontrada, no pertenece al usuario o no está en estado NEW");
      });

      it("should return 404 when trying to cancel an order from different user", async () => {
        const differentUserOrder = await OrderRepository.getInstance().findOrdersByUserId("1");
        const res = await request(app)
          .patch(`/api/orders/${differentUserOrder[0].id}/cancel`)
          .send({ userid: "2" })
          .expect(404);
        expect(res.body.error).toContain("Orden no encontrada, no pertenece al usuario o no está en estado NEW");
      });

      it("should return 404 when trying to cancel an order that is not NEW", async () => {
        const filledOrder = await OrderRepository.getInstance().findFilledOrdersByUserId("1");
        const res = await request(app)
          .patch(`/api/orders/${filledOrder[0].id}/cancel`)
          .send({ userid: "1" })
          .expect(404);
        expect(res.body.error).toContain("Orden no encontrada, no pertenece al usuario o no está en estado NEW");
      });
    });
  });
});
