import { beforeEach, describe, expect, test, vi } from "vitest";
import { deepQuerySelector, deepQuerySelectorAll } from "../__helpers__/web.helpers";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    vi.resetModules();
    window.localStorage.clear();
    document.body.innerHTML = "";
});

async function waitForElement(selector: string): Promise<HTMLElement> {
    for (let attempt: number = 0; attempt < 30; attempt++) {
        const element: HTMLElement | null = deepQuerySelector(document, selector);

        if (element) {
            return element;
        }

        await new Promise(resolve => setTimeout(resolve, 0));
    }

    throw new Error(`Element not found for selector: ${selector}`);
}

async function waitForButtonByText(label: string): Promise<HTMLButtonElement> {
    for (let attempt: number = 0; attempt < 30; attempt++) {
        const button: HTMLButtonElement | undefined = deepQuerySelectorAll(document, "button")
            .find((element: HTMLElement): boolean => element.textContent.trim() === label) as HTMLButtonElement | undefined;

        if (button) {
            return button;
        }

        await new Promise(resolve => setTimeout(resolve, 0));
    }

    throw new Error(`Button not found with label: ${label}`);
}

describe("Winkelwagen page", () => {
    test("shows loyalty points based on the cart total and updates after discount", async () => {
        window.localStorage.setItem("questoria-cart", JSON.stringify([
            {
                gameId: 5,
                title: "Portal 2",
                description: "Co-op puzzels",
                price: 19.99,
                image: null,
                quantity: 1,
            },
            {
                gameId: 6,
                title: "Elden Ring",
                description: "Open world RPG",
                price: 49.95,
                image: null,
                quantity: 1,
            },
        ]));

        document.body.innerHTML = "<webshop-cart></webshop-cart>";
        await import("@web/pages/winkelwagen");

        const loyaltyPoints: HTMLElement = await waitForElement(".overzicht-punten");
        expect(loyaltyPoints.textContent).toBe("69 punten");

        const discountInput: HTMLInputElement = (await waitForElement(".kortingscode-input")) as HTMLInputElement;
        const discountButton: HTMLButtonElement = await waitForButtonByText("Toepassen");

        discountInput.value = "WELKOM10";
        discountButton.click();

        expect(loyaltyPoints.textContent).toBe("62 punten");
    });

    test("shows a fixed digital quantity and removes an item after confirmation", async () => {
        window.localStorage.setItem("questoria-cart", JSON.stringify([
            {
                gameId: 5,
                title: "Portal 2",
                description: "Co-op puzzels",
                price: 19.99,
                image: null,
                quantity: 3,
            },
        ]));

        document.body.innerHTML = "<webshop-cart></webshop-cart>";
        await import("@web/pages/winkelwagen");

        expect(deepQuerySelector(document, ".Inloggen")).toBeNull();

        const quantityLabel: HTMLElement = await waitForElement(".product-aantal");
        expect(quantityLabel.textContent).toContain("Aantal: 1 (digitaal product)");
        expect(deepQuerySelector(document, ".quantity-button")).toBeNull();

        const removeButton: HTMLButtonElement = await waitForButtonByText("Verwijderen");
        removeButton.click();

        const confirmButton: HTMLButtonElement = await waitForButtonByText("Ja, verwijderen");
        confirmButton.click();

        const emptyCartMessage: HTMLElement = await waitForElement(".winkelwagen-leeg");
        expect(emptyCartMessage).toBeTruthy();
        expect((emptyCartMessage as HTMLParagraphElement).style.display).toBe("block");

        const storedCart: string | null = window.localStorage.getItem("questoria-cart");
        expect(storedCart).toBeTruthy();
        expect(JSON.parse(storedCart!)).toEqual([]);
    });
});
