import { beforeEach, describe, expect, test, vi } from "vitest";
import { ApiCartError, ApiCartService, ApiCartSummary } from "@web/services/ApiCartService";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    window.localStorage.clear();
    fetchMock.resetMocks();
});

describe("ApiCartService", () => {
    test("addItem posts to the authenticated cart endpoint", async () => {
        const apiCartService: ApiCartService = new ApiCartService();
        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-123",
            customer: {
                customerId: 44,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        fetchMock.mockResponseOnce(JSON.stringify({
            items: [
                {
                    gameId: 10,
                    title: "Elden Ring",
                    description: "Open world RPG",
                    price: 49.95,
                    image: null,
                    quantity: 1,
                },
            ],
            totalItems: 1,
            totalPrice: 49.95,
        }));

        const summary: ApiCartSummary = await apiCartService.addItem(10);

        expect(summary.totalItems).toBe(1);
        const firstCall: [string, RequestInit] = fetchMock.mock.calls[0] as [string, RequestInit];
        const requestHeaders: Record<string, string> = firstCall[1].headers as Record<string, string>;

        expect(firstCall[0]).toBe("/cart/add");
        expect(firstCall[1].method).toBe("POST");
        expect(firstCall[1].credentials).toBe("include");
        expect(requestHeaders["Content-Type"]).toBe("application/json");
        expect(requestHeaders["x-session"]).toBe("session-123");
        expect(firstCall[1].body).toBe(JSON.stringify({
            gameId: 10,
            quantity: 1,
        }));
    });

    test("removeItem sends a delete request", async () => {
        const apiCartService: ApiCartService = new ApiCartService();

        fetchMock.mockResponseOnce(JSON.stringify({
            items: [],
            totalItems: 0,
            totalPrice: 0,
        }));

        const summary: ApiCartSummary = await apiCartService.removeItem(10);

        expect(summary.items).toHaveLength(0);
        expect(fetchMock).toHaveBeenCalledWith("/cart/10", expect.objectContaining({
            method: "DELETE",
            credentials: "include",
        }));
    });

    test("getCart returns cart summary", async () => {
        const apiCartService: ApiCartService = new ApiCartService();

        fetchMock.mockResponseOnce(JSON.stringify({
            items: [
                {
                    gameId: 20,
                    title: "Portal 2",
                    description: "Co-op puzzels",
                    price: 19.99,
                    image: null,
                    quantity: 1,
                },
            ],
            totalItems: 1,
            totalPrice: 19.99,
        }));

        const summary: ApiCartSummary = await apiCartService.getCart();

        expect(summary.totalPrice).toBe(19.99);
        expect(fetchMock).toHaveBeenCalledWith("/cart", expect.objectContaining({
            method: "GET",
            credentials: "include",
        }));
    });

    test("addItem throws ApiCartError with API message when the request fails", async () => {
        const apiCartService: ApiCartService = new ApiCartService();

        fetchMock.mockResponseOnce(JSON.stringify({
            message: "Digital products can only be added once.",
        }), {
            status: 409,
        });

        await expect(apiCartService.addItem(10))
            .rejects
            .toMatchObject({
                name: "ApiCartError",
                statusCode: 409,
                message: "Digital products can only be added once.",
            });
    });

    test("isAuthenticated reflects stored auth session", () => {
        const apiCartService: ApiCartService = new ApiCartService();

        expect(apiCartService.isAuthenticated()).toBe(false);

        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-123",
            customer: {
                customerId: 44,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        expect(apiCartService.isAuthenticated()).toBe(true);
    });

    test("removeItem falls back to a default message when the API error payload is empty", async () => {
        const apiCartService: ApiCartService = new ApiCartService();

        fetchMock.mockResponseOnce("", {
            status: 500,
        });

        let thrownError: ApiCartError | null = null;

        try {
            await apiCartService.removeItem(10);
        }
        catch (error: unknown) {
            thrownError = error as ApiCartError;
        }

        expect(thrownError).toBeInstanceOf(ApiCartError);
        expect(thrownError?.statusCode).toBe(500);
        expect(thrownError?.message).toBe("Verwijderen uit winkelwagen mislukt.");
    });
});
