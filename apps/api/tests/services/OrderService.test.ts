import { beforeEach, describe, expect, test, vi } from "vitest";
import { createMockDatabaseService, MockDatabaseService } from "../__helpers__/databaseService.helpers";
import { OrderService } from "@api/services/OrderService";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
});

describe("OrderService", () => {
    test("createOrder stores normalized customer details for account history matching", async () => {
        const orderService: OrderService = new OrderService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query
            .mockResolvedValueOnce([
                { columnName: "order_number" },
                { columnName: "total_price" },
                { columnName: "status" },
                { columnName: "customer_name" },
                { columnName: "customer_email" },
            ])
            .mockResolvedValueOnce({
                insertId: 123,
                affectedRows: 1,
            });

        const orderId: number = await orderService.createOrder({
            customerName: " Player One ",
            customerEmail: " Player@Example.com ",
            totalPrice: 49.95,
        });

        expect(orderId).toBe(123);
        expect(mockDatabaseService.query).toHaveBeenCalledWith(
            expect.anything(),
            expect.stringContaining("INSERT INTO orders"),
            expect.stringMatching(/^ORD-/),
            49.95,
            "pending",
            "Player One",
            "player@example.com"
        );
    });

    test("createOrder stores order lines when an order line table is available", async () => {
        const orderService: OrderService = new OrderService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query
            .mockResolvedValueOnce([
                { columnName: "order_number" },
                { columnName: "total_price" },
                { columnName: "status" },
                { columnName: "customer_name" },
                { columnName: "customer_email" },
            ])
            .mockResolvedValueOnce({
                insertId: 123,
                affectedRows: 1,
            })
            .mockResolvedValueOnce([
                { tableName: "order_lines" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_id" },
                { columnName: "game_id" },
                { columnName: "product_name" },
                { columnName: "quantity" },
                { columnName: "unit_price" },
                { columnName: "subtotal" },
            ])
            .mockResolvedValueOnce({
                insertId: 1,
                affectedRows: 1,
            });

        const orderId: number = await orderService.createOrder({
            customerName: "Player One",
            customerEmail: "player@example.com",
            totalPrice: 49.95,
            items: [
                {
                    gameId: 1,
                    productName: "Elden Ring",
                    quantity: 1,
                    unitPrice: 49.95,
                },
            ],
        });

        expect(orderId).toBe(123);
        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            5,
            expect.anything(),
            expect.stringContaining("INSERT INTO `order_lines`"),
            123,
            1,
            "Elden Ring",
            1,
            49.95,
            49.95
        );
    });
});
