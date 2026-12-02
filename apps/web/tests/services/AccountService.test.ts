import { beforeEach, describe, expect, test, vi } from "vitest";
import { CustomerOrderDetail, CustomerOrderSummary, CustomerProfile } from "@shared/types";
import { AccountService, AccountUnauthorizedError } from "@web/services/AccountService";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    window.localStorage.clear();
    fetchMock.resetMocks();
});

describe("AccountService", () => {
    test("getProfile returns profile data for authenticated customers", async () => {
        const accountService: AccountService = new AccountService();

        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-123",
            customer: {
                customerId: 44,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        fetchMock.mockResponseOnce(JSON.stringify({
            customerId: 44,
            name: "Player One",
            email: "player@example.com",
            address: "Kerkstraat 12",
            postalCode: "1234 AB",
            city: "Amsterdam",
            loyaltyPoints: 120,
        }));

        const profile: CustomerProfile = await accountService.getProfile();

        expect(profile.name).toBe("Player One");
        expect(fetchMock).toHaveBeenCalledWith("/account/profile", expect.objectContaining({
            method: "GET",
            credentials: "include",
            headers: {
                "x-session": "session-123",
            },
        }));
    });

    test("getOrders returns historical orders", async () => {
        const accountService: AccountService = new AccountService();

        fetchMock.mockResponseOnce(JSON.stringify([
            {
                orderId: 102,
                orderNumber: "ORD-102",
                orderDate: "2026-05-01T09:00:00.000Z",
                status: "paid",
                totalPrice: 49.95,
                loyaltyPointsEarned: 49,
            },
            {
                orderId: 90,
                orderNumber: "ORD-090",
                orderDate: "2026-04-20T10:00:00.000Z",
                status: "pending",
                totalPrice: 29.99,
                loyaltyPointsEarned: 0,
            },
        ]));

        const orders: CustomerOrderSummary[] = await accountService.getOrders();

        expect(orders).toHaveLength(2);
        expect(orders[0].orderNumber).toBe("ORD-102");
        expect(fetchMock).toHaveBeenCalledWith("/account/orders", expect.objectContaining({
            method: "GET",
            credentials: "include",
        }));
    });

    test("getOrderDetails returns one order with order lines", async () => {
        const accountService: AccountService = new AccountService();

        fetchMock.mockResponseOnce(JSON.stringify({
            orderId: 102,
            orderNumber: "ORD-102",
            orderDate: "2026-05-01T09:00:00.000Z",
            status: "paid",
            totalPrice: 49.95,
            loyaltyPointsEarned: 49,
            lines: [
                {
                    lineId: 1,
                    productName: "Elden Ring",
                    quantity: 2,
                    unitPrice: 24.98,
                    subtotal: 49.96,
                },
            ],
        }));

        const order: CustomerOrderDetail = await accountService.getOrderDetails(102);

        expect(order.orderId).toBe(102);
        expect(order.lines).toHaveLength(1);
        expect(order.lines[0].productName).toBe("Elden Ring");
        expect(fetchMock).toHaveBeenCalledWith("/account/orders/102", expect.objectContaining({
            method: "GET",
            credentials: "include",
        }));
    });

    test("getProfile surfaces API error messages", async () => {
        const accountService: AccountService = new AccountService();

        fetchMock.mockResponseOnce(JSON.stringify({
            message: "Klantprofiel niet gevonden.",
        }), {
            status: 404,
        });

        await expect(accountService.getProfile())
            .rejects
            .toThrow("Klantprofiel niet gevonden.");
    });

    test("getProfile throws a session error when the API returns unauthorized", async () => {
        const accountService: AccountService = new AccountService();

        fetchMock.mockResponseOnce("", {
            status: 401,
        });

        await expect(accountService.getProfile())
            .rejects
            .toBeInstanceOf(AccountUnauthorizedError);
    });

    test("getOrderDetails validates order id before calling the API", async () => {
        const accountService: AccountService = new AccountService();

        await expect(accountService.getOrderDetails(0))
            .rejects
            .toThrow("Ongeldig bestelnummer.");

        expect(fetchMock).not.toHaveBeenCalled();
    });
});
