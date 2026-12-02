import { beforeEach, describe, expect, test, vi } from "vitest";
import { CheckoutComponent } from "@web/components/CheckoutComponent";
import { createMockWindowLocation, deepQuerySelector } from "../__helpers__/web.helpers";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    window.localStorage.clear();
    document.body.innerHTML = "";
    fetchMock.resetMocks();
});

describe("CheckoutComponent", () => {
    test("shows loyalty points based on the checkout total", () => {
        window.localStorage.setItem("questoria-cart", JSON.stringify([
            {
                gameId: 1,
                title: "Elden Ring",
                description: "Open world RPG",
                price: 49.95,
                image: null,
                quantity: 1,
            },
            {
                gameId: 2,
                title: "Portal 2",
                description: "Co-op puzzels",
                price: 19.99,
                image: null,
                quantity: 1,
            },
        ]));

        const component: CheckoutComponent = new CheckoutComponent();
        document.body.append(component);

        const loyaltyPoints: HTMLElement = deepQuerySelector(document, ".overzicht-punten") as HTMLElement;

        expect(loyaltyPoints.textContent).toBe("69 punten");
    });
    test("uses the authenticated customer's account email when creating an order", async () => {
        const locationMock: Location = createMockWindowLocation();
        locationMock.origin = "http://localhost";
        locationMock.href = "http://localhost/betaling.html";

        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-123",
            customer: {
                customerId: 44,
                email: "player@example.com",
                name: "Player One",
            },
        }));
        window.localStorage.setItem("questoria-cart", JSON.stringify([
            {
                gameId: 1,
                title: "Elden Ring",
                description: "Open world RPG",
                price: 49.95,
                image: null,
                quantity: 1,
            },
        ]));

        fetchMock
            .mockResponseOnce(JSON.stringify({ orderId: 123 }))
            .mockResponseOnce(JSON.stringify({ checkoutUrl: "https://payment.example/checkout" }));

        const component: CheckoutComponent = new CheckoutComponent();
        document.body.append(component);

        const accountPromptForAuthenticatedUser: HTMLElement = deepQuerySelector(document, ".Inloggen") as HTMLElement;
        const accountLinkForAuthenticatedUser: HTMLAnchorElement = accountPromptForAuthenticatedUser.querySelector(".Inlog-knop") as HTMLAnchorElement;
        expect(accountPromptForAuthenticatedUser.textContent).toContain("Gegevens bewaren?");
        expect(accountLinkForAuthenticatedUser.getAttribute("href")).toBe("accountmaken.html");

        const emailInput: HTMLInputElement = deepQuerySelector(document, "#email") as HTMLInputElement;
        emailInput.value = "different@example.com";

        const form: HTMLFormElement = deepQuerySelector(document, "#betalingForm") as HTMLFormElement;
        form.dispatchEvent(new Event("submit", {
            bubbles: true,
            cancelable: true,
        }));

        await waitFor(() => fetchMock.mock.calls.length === 2);

        expect(fetchMock).toHaveBeenNthCalledWith(1, "/api/orders", expect.objectContaining({
            method: "POST",
            body: JSON.stringify({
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
            }),
        }));
    });

    test("shows account creation prompt for guest checkout", () => {
        const component: CheckoutComponent = new CheckoutComponent();
        document.body.append(component);

        const accountPrompt: HTMLElement = deepQuerySelector(document, ".Inloggen") as HTMLElement;
        const accountLink: HTMLAnchorElement = accountPrompt.querySelector(".Inlog-knop") as HTMLAnchorElement;

        expect(accountPrompt.textContent).toContain("Gegevens bewaren?");
        expect(accountLink.getAttribute("href")).toBe("accountmaken.html");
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
