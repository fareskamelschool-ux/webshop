import { AccountError, AccountService } from "@api/services/AccountService";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { createMockDatabaseService, MockDatabaseService } from "../__helpers__/databaseService.helpers";
import { CustomerOrderDetail, CustomerOrderSummary, CustomerProfile } from "@shared/types";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
});

describe("AccountService", () => {
    test("getProfileByCustomerId returns profile data for an existing customer", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query
            .mockResolvedValueOnce([
                { columnName: "address" },
                { columnName: "postal_code" },
                { columnName: "city" },
                { columnName: "loyalty_points" },
            ])
            .mockResolvedValueOnce([
                {
                    customerId: 44,
                    name: "Player One",
                    email: "player@example.com",
                    address: "Kerkstraat 12",
                    postalCode: "1234 AB",
                    city: "Amsterdam",
                    loyaltyPoints: "120",
                },
            ]);

        const profile: CustomerProfile = await accountService.getProfileByCustomerId(44);

        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            1,
            expect.anything(),
            expect.stringContaining("INFORMATION_SCHEMA.COLUMNS"),
            "customer"
        );
        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            2,
            expect.anything(),
            expect.stringContaining("AS postalCode"),
            44
        );
        expect(profile).toEqual({
            customerId: 44,
            name: "Player One",
            email: "player@example.com",
            address: "Kerkstraat 12",
            postalCode: "1234 AB",
            city: "Amsterdam",
            loyaltyPoints: 120,
        });
        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });

    test("getProfileByCustomerId falls back to null when optional columns are unavailable", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([
                {
                    customerId: 20,
                    name: "Player Two",
                    email: "player2@example.com",
                    address: null,
                    postalCode: null,
                    city: null,
                    loyaltyPoints: null,
                },
            ]);

        const profile: CustomerProfile = await accountService.getProfileByCustomerId(20);

        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            2,
            expect.anything(),
            expect.stringContaining("NULL AS address"),
            20
        );
        expect(profile).toEqual({
            customerId: 20,
            name: "Player Two",
            email: "player2@example.com",
            address: null,
            postalCode: null,
            city: null,
            loyaltyPoints: 0,
        });
        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });

    test("getProfileByCustomerId throws AccountError when profile does not exist", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([]);

        await expect(accountService.getProfileByCustomerId(9999))
            .rejects
            .toMatchObject<AccountError>({
                message: "Klantprofiel niet gevonden.",
                statusCode: 404,
            });

        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });

    test("getOrderHistoryByCustomerId returns orders sorted by newest first using email fallback", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query
            .mockResolvedValueOnce([
                { email: "Player@Example.com" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_id" },
                { columnName: "order_number" },
                { columnName: "created" },
                { columnName: "status" },
                { columnName: "total_price" },
                { columnName: "loyalty_points_earned" },
                { columnName: "customer_email" },
                { columnName: "address" },
                { columnName: "postal_code" },
                { columnName: "city" },
            ])
            .mockResolvedValueOnce([
                {
                    orderId: 102,
                    orderNumber: "ORD-102",
                    orderDate: new Date("2026-05-01T09:00:00.000Z"),
                    status: "PAID",
                    totalPrice: "49.95",
                    orderAddress: "Kerkstraat 12",
                    orderStreet: null,
                    orderHouseNumber: null,
                    orderPostalCode: "1234 AB",
                    orderCity: "Amsterdam",
                    loyaltyPointsEarned: "49",
                },
                {
                    orderId: 90,
                    orderNumber: "ORD-090",
                    orderDate: "2026-04-20 10:00:00",
                    status: "pending",
                    totalPrice: "29.99",
                    orderAddress: "Dorpsstraat 7",
                    orderStreet: null,
                    orderHouseNumber: null,
                    orderPostalCode: "2345 CD",
                    orderCity: "Rotterdam",
                    loyaltyPointsEarned: "0",
                },
            ])
            .mockResolvedValueOnce([
                { tableName: "order_lines" },
                { tableName: "game" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_line_id" },
                { columnName: "order_id" },
                { columnName: "game_id" },
                { columnName: "quantity" },
                { columnName: "unit_price" },
                { columnName: "subtotal" },
            ])
            .mockResolvedValueOnce([
                {
                    lineId: 1,
                    productName: "Elden Ring",
                    quantity: "2",
                    unitPrice: "24.98",
                    subtotal: "49.96",
                },
            ])
            .mockResolvedValueOnce([
                { tableName: "order_lines" },
                { tableName: "game" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_line_id" },
                { columnName: "order_id" },
                { columnName: "game_id" },
                { columnName: "quantity" },
                { columnName: "unit_price" },
                { columnName: "subtotal" },
            ])
            .mockResolvedValueOnce([
                {
                    lineId: 2,
                    productName: "Portal 2",
                    quantity: "1",
                    unitPrice: "29.99",
                    subtotal: "29.99",
                },
            ]);

        const orders: CustomerOrderSummary[] = await accountService.getOrderHistoryByCustomerId(44);

        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            3,
            expect.anything(),
            expect.stringContaining("ORDER BY `created` DESC, `order_id` DESC"),
            "player@example.com"
        );
        expect(orders).toEqual([
            {
                orderId: 102,
                orderNumber: "ORD-102",
                orderDate: "2026-05-01T09:00:00.000Z",
                status: "paid",
                totalPrice: 49.95,
                loyaltyPointsEarned: 49,
                orderAddress: "Kerkstraat 12",
                orderPostalCode: "1234 AB",
                orderCity: "Amsterdam",
                orderedProducts: [
                    {
                        productName: "Elden Ring",
                        quantity: 2,
                    },
                ],
            },
            {
                orderId: 90,
                orderNumber: "ORD-090",
                orderDate: "2026-04-20 10:00:00",
                status: "pending",
                totalPrice: 29.99,
                loyaltyPointsEarned: 0,
                orderAddress: "Dorpsstraat 7",
                orderPostalCode: "2345 CD",
                orderCity: "Rotterdam",
                orderedProducts: [
                    {
                        productName: "Portal 2",
                        quantity: 1,
                    },
                ],
            },
        ]);
        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });

    test("getOrderHistoryByCustomerId filters by customer id when the schema contains customer_id", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query
            .mockResolvedValueOnce([
                { email: "player@example.com" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_id" },
                { columnName: "customer_id" },
            ])
            .mockResolvedValueOnce([
                {
                    orderId: 13,
                    orderNumber: null,
                    orderDate: null,
                    status: null,
                    totalPrice: null,
                },
            ])
            .mockResolvedValueOnce([]);

        const orders: CustomerOrderSummary[] = await accountService.getOrderHistoryByCustomerId(44);

        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            3,
            expect.anything(),
            expect.stringContaining("WHERE (`customer_id` = ?)"),
            44
        );
        expect(orders).toEqual([
            {
                orderId: 13,
                orderNumber: "ORD-13",
                orderDate: null,
                status: "unknown",
                totalPrice: 0,
                loyaltyPointsEarned: 0,
                orderAddress: null,
                orderPostalCode: null,
                orderCity: null,
                orderedProducts: [],
            },
        ]);
        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });

    test("getOrderHistoryByCustomerId matches checkout orders by email when customer id is missing", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query
            .mockResolvedValueOnce([
                { email: "player@example.com" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_id" },
                { columnName: "customer_id" },
                { columnName: "customer_email" },
                { columnName: "order_number" },
                { columnName: "total_price" },
                { columnName: "loyalty_points_earned" },
            ])
            .mockResolvedValueOnce([
                {
                    orderId: 123,
                    orderNumber: "ORD-123",
                    orderDate: null,
                    status: "pending",
                    totalPrice: "49.95",
                    loyaltyPointsEarned: "0",
                },
            ])
            .mockResolvedValueOnce([]);

        const orders: CustomerOrderSummary[] = await accountService.getOrderHistoryByCustomerId(44);

        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            3,
            expect.anything(),
            expect.stringContaining("WHERE (`customer_id` = ? OR LOWER(`customer_email`) = ?)"),
            44,
            "player@example.com"
        );
        expect(orders).toEqual([
            {
                orderId: 123,
                orderNumber: "ORD-123",
                orderDate: null,
                status: "pending",
                totalPrice: 49.95,
                loyaltyPointsEarned: 0,
                orderAddress: null,
                orderPostalCode: null,
                orderCity: null,
                orderedProducts: [],
            },
        ]);
        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });

    test("getOrderHistoryByCustomerId throws AccountError when no supported customer relation exists", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query
            .mockResolvedValueOnce([
                { email: "player@example.com" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_id" },
                { columnName: "status" },
            ]);

        await expect(accountService.getOrderHistoryByCustomerId(44))
            .rejects
            .toMatchObject<AccountError>({
                message: "Orderhistorie kon niet worden geladen door een databaseconfiguratie.",
                statusCode: 500,
            });

        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });

    test("getOrderDetailsByCustomerId returns an owned order with order lines", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query
            .mockResolvedValueOnce([
                { email: "player@example.com" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_id" },
                { columnName: "order_number" },
                { columnName: "created" },
                { columnName: "status" },
                { columnName: "total_price" },
                { columnName: "loyalty_points_earned" },
                { columnName: "customer_email" },
                { columnName: "street_name" },
                { columnName: "house_number" },
                { columnName: "postcode" },
                { columnName: "city" },
            ])
            .mockResolvedValueOnce([
                {
                    orderId: 102,
                    orderNumber: "ORD-102",
                    orderDate: new Date("2026-05-01T09:00:00.000Z"),
                    status: "PAID",
                    totalPrice: "49.95",
                    orderAddress: null,
                    orderStreet: "Kerkstraat",
                    orderHouseNumber: "12A",
                    orderPostalCode: "1234 AB",
                    orderCity: "Amsterdam",
                    loyaltyPointsEarned: "49",
                },
            ])
            .mockResolvedValueOnce([
                { tableName: "orders" },
                { tableName: "order_lines" },
                { tableName: "game" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_line_id" },
                { columnName: "order_id" },
                { columnName: "game_id" },
                { columnName: "quantity" },
                { columnName: "unit_price" },
                { columnName: "subtotal" },
            ])
            .mockResolvedValueOnce([
                {
                    lineId: 1,
                    productName: "Elden Ring",
                    quantity: "2",
                    unitPrice: "24.98",
                    subtotal: "49.96",
                },
            ]);

        const order: CustomerOrderDetail = await accountService.getOrderDetailsByCustomerId(44, 102);

        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            3,
            expect.anything(),
            expect.stringContaining("WHERE `order_id` = ?"),
            102,
            "player@example.com"
        );
        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            6,
            expect.anything(),
            expect.stringContaining("FROM `order_lines` ol"),
            102
        );
        expect(order).toEqual({
            orderId: 102,
            orderNumber: "ORD-102",
            orderDate: "2026-05-01T09:00:00.000Z",
            status: "paid",
            totalPrice: 49.95,
            loyaltyPointsEarned: 49,
            orderAddress: "Kerkstraat 12A",
            orderPostalCode: "1234 AB",
            orderCity: "Amsterdam",
            orderedProducts: [
                {
                    productName: "Elden Ring",
                    quantity: 2,
                },
            ],
            lines: [
                {
                    lineId: 1,
                    productName: "Elden Ring",
                    quantity: 2,
                    unitPrice: 24.98,
                    subtotal: 49.96,
                },
            ],
        });
        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });

    test("getOrderDetailsByCustomerId returns an empty lines array when no line table exists", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query
            .mockResolvedValueOnce([
                { email: "player@example.com" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_id" },
                { columnName: "customer_id" },
            ])
            .mockResolvedValueOnce([
                {
                    orderId: 13,
                    orderNumber: null,
                    orderDate: null,
                    status: null,
                    totalPrice: null,
                },
            ])
            .mockResolvedValueOnce([
                { tableName: "orders" },
                { tableName: "customer" },
            ]);

        const order: CustomerOrderDetail = await accountService.getOrderDetailsByCustomerId(44, 13);

        expect(order).toEqual({
            orderId: 13,
            orderNumber: "ORD-13",
            orderDate: null,
            status: "unknown",
            totalPrice: 0,
            loyaltyPointsEarned: 0,
            orderAddress: null,
            orderPostalCode: null,
            orderCity: null,
            orderedProducts: [],
            lines: [],
        });
        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });

    test("getOrderDetailsByCustomerId throws AccountError when the order does not exist", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        mockDatabaseService.query
            .mockResolvedValueOnce([
                { email: "player@example.com" },
            ])
            .mockResolvedValueOnce([
                { columnName: "order_id" },
                { columnName: "customer_id" },
            ])
            .mockResolvedValueOnce([]);

        await expect(accountService.getOrderDetailsByCustomerId(44, 404))
            .rejects
            .toMatchObject<AccountError>({
                message: "Bestelling niet gevonden.",
                statusCode: 404,
            });

        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });

    test("getProfileByCustomerId throws AccountError for invalid customer ids", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        await expect(accountService.getProfileByCustomerId(0))
            .rejects
            .toMatchObject<AccountError>({
                message: "Ongeldige klant-ID.",
                statusCode: 400,
            });

        expect(mockDatabaseService.openConnection.mock.calls.length).toBe(0);
    });

    test("getOrderDetailsByCustomerId throws AccountError for invalid order ids", async () => {
        const accountService: AccountService = new AccountService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        await expect(accountService.getOrderDetailsByCustomerId(44, 0))
            .rejects
            .toMatchObject<AccountError>({
                message: "Ongeldig bestelnummer.",
                statusCode: 400,
            });

        expect(mockDatabaseService.openConnection.mock.calls.length).toBe(0);
    });
});
