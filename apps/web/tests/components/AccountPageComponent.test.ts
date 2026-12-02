import userEvent, { UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { MockProxy } from "vitest-mock-extended";
import { AccountPageComponent } from "@web/components/AccountPageComponent";
import { AccountService, AccountUnauthorizedError } from "@web/services/AccountService";
import { createMockWindowLocation, deepQuerySelector } from "../__helpers__/web.helpers";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    window.localStorage.clear();
    document.body.innerHTML = "";
});

describe("AccountPageComponent", () => {
    test("redirects to login when the user is not authenticated", () => {
        const locationMock: MockProxy<Location> = createMockWindowLocation();
        const replaceMock: ReturnType<typeof vi.fn> = vi.fn();
        locationMock.origin = "http://localhost";
        locationMock.pathname = "/";
        locationMock.search = "";
        locationMock.hash = "";
        locationMock.replace = replaceMock;

        const component: AccountPageComponent = new AccountPageComponent();
        document.body.append(component);

        expect(replaceMock).toBeCalledWith("/login.html?redirect=%2F");
    });

    test("shows loading feedback first and then loaded state", async () => {
        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-123",
            customer: {
                customerId: 44,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        vi.spyOn(AccountService.prototype, "getProfile").mockResolvedValue({
            customerId: 44,
            name: "Player One",
            email: "player@example.com",
            address: "Kerkstraat 12",
            postalCode: "1234 AB",
            city: "Amsterdam",
            loyaltyPoints: 120,
        });

        vi.spyOn(AccountService.prototype, "getOrders").mockResolvedValue([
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
        ]);

        const component: AccountPageComponent = new AccountPageComponent();
        document.body.append(component);

        const loadingMessage: HTMLElement | null = deepQuerySelector(document, ".state-message.loading");
        expect(loadingMessage?.textContent).toContain("worden geladen");

        await waitFor(() => deepQuerySelector(document, ".placeholder-grid") !== null);

        const successMessage: HTMLElement | null = deepQuerySelector(document, ".state-message.success");
        expect(successMessage?.textContent).toContain("succesvol geladen");

        const profileCard: HTMLElement | null = deepQuerySelector(document, ".profile-card");
        expect(profileCard?.textContent).toContain("Player One");
        expect(profileCard?.textContent).toContain("player@example.com");
        expect(profileCard?.textContent).toContain("Kerkstraat 12");
        expect(profileCard?.textContent).toContain("1234 AB");
        expect(profileCard?.textContent).toContain("Amsterdam");

        const ordersCard: HTMLElement | null = deepQuerySelector(document, ".orders-card");
        expect(ordersCard?.textContent).toContain("ORD-102");
        expect(ordersCard?.textContent).toContain("paid");
        expect(ordersCard?.textContent).toContain("01-05-2026");
        expect(ordersCard?.textContent).toContain("€");
        expect(ordersCard?.textContent).toContain("Elden Ring");
        expect(ordersCard?.textContent).toContain("x2");
    });

    test("shows a fallback when optional profile fields are empty", async () => {
        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-123",
            customer: {
                customerId: 44,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        vi.spyOn(AccountService.prototype, "getProfile").mockResolvedValue({
            customerId: 44,
            name: "Player One",
            email: "player@example.com",
            address: null,
            postalCode: "",
            city: null,
            loyaltyPoints: 0,
        });

        vi.spyOn(AccountService.prototype, "getOrders").mockResolvedValue([]);

        const component: AccountPageComponent = new AccountPageComponent();
        document.body.append(component);

        await waitFor(() => deepQuerySelector(document, ".profile-card") !== null);

        const profileCard: HTMLElement | null = deepQuerySelector(document, ".profile-card");
        expect(profileCard?.textContent).toContain("Niet ingevuld");

        const ordersCard: HTMLElement | null = deepQuerySelector(document, ".orders-card");
        expect(ordersCard?.textContent).toContain("Je hebt nog geen bestellingen geplaatst.");
    });

    test("loads and shows order lines when an order is opened", async () => {
        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-123",
            customer: {
                customerId: 44,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        vi.spyOn(AccountService.prototype, "getProfile").mockResolvedValue({
            customerId: 44,
            name: "Player One",
            email: "player@example.com",
            address: "Kerkstraat 12",
            postalCode: "1234 AB",
            city: "Amsterdam",
            loyaltyPoints: 120,
        });

        vi.spyOn(AccountService.prototype, "getOrders").mockResolvedValue([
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
        ]);

        const getOrderDetailsSpy: ReturnType<typeof vi.spyOn> =
            vi.spyOn(AccountService.prototype, "getOrderDetails").mockResolvedValue({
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

        const component: AccountPageComponent = new AccountPageComponent();
        document.body.append(component);

        await waitFor(() => deepQuerySelector(document, ".order-details-button") !== null);

        const detailsButton: HTMLElement = deepQuerySelector(document, ".order-details-button")!;
        const user: UserEvent = userEvent.setup();
        await user.click(detailsButton);

        await waitFor(() => deepQuerySelector(document, ".order-line") !== null);

        const orderLine: HTMLElement | null = deepQuerySelector(document, ".order-line");
        expect(getOrderDetailsSpy).toBeCalledWith(102);
        expect(orderLine?.textContent).toContain("Elden Ring");
        expect(orderLine?.textContent).toContain("2");
        expect(orderLine?.textContent).toContain("€");
        expect(deepQuerySelector(document, ".order-details-button")?.textContent).toContain("Details verbergen");
    });

    test("shows an error message when account data fails to load", async () => {
        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-123",
            customer: {
                customerId: 44,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        vi.spyOn(AccountService.prototype, "getProfile").mockRejectedValue(new Error("Klantprofiel laden mislukt."));
        vi.spyOn(AccountService.prototype, "getOrders").mockResolvedValue([]);

        const component: AccountPageComponent = new AccountPageComponent();
        document.body.append(component);

        await waitFor(() => deepQuerySelector(document, ".state-message.error") !== null);

        const errorMessage: HTMLElement | null = deepQuerySelector(document, ".state-message.error");
        expect(errorMessage?.textContent).toContain("Klantprofiel laden mislukt.");
    });

    test("clears stale auth and redirects when the API rejects the session", async () => {
        const locationMock: MockProxy<Location> = createMockWindowLocation();
        const replaceMock: ReturnType<typeof vi.fn> = vi.fn();
        locationMock.origin = "http://localhost";
        locationMock.pathname = "/account.html";
        locationMock.search = "";
        locationMock.hash = "";
        locationMock.replace = replaceMock;

        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "expired-session",
            customer: {
                customerId: 44,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        vi.spyOn(AccountService.prototype, "getProfile").mockRejectedValue(new AccountUnauthorizedError());
        vi.spyOn(AccountService.prototype, "getOrders").mockResolvedValue([]);
        fetchMock.mockResponseOnce("", { status: 401 });

        const component: AccountPageComponent = new AccountPageComponent();
        document.body.append(component);

        await waitFor(() => window.localStorage.getItem("questoria-auth") === null);

        expect(replaceMock).toBeCalledWith("/login.html?redirect=%2Faccount.html");
    });
});

async function waitFor(predicate: () => boolean, maxAttempts: number = 10): Promise<void> {
    for (let attempt: number = 0; attempt < maxAttempts; attempt++) {
        if (predicate()) {
            return;
        }

        await new Promise(resolve => setTimeout(resolve, 0));
    }

    throw new Error("Expected condition was not met in time.");
}
