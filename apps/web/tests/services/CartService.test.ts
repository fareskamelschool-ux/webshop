import { beforeEach, describe, expect, test } from "vitest";
import { Game } from "@shared/types";
import { CartService } from "@web/services/CartService";

/**
 * Creates a deterministic game object for cart unit tests.
 *
 * @param gameId - Unique game identifier.
 * @param title - Display title of the game.
 * @param price - Unit price used in total calculations.
 * @returns A fully populated game object.
 */
function createGame(gameId: number, title: string, price: number = 59.99): Game {
    return {
        gameId,
        sku: `SKU-${gameId}`,
        title,
        description: `${title} description`,
        price,
        stock: 99,
        image: null,
        url: `/products/${gameId}`,
        rating: null,
        ageRating: null,
        isBestseller: 0,
        isOnSale: 0,
    };
}

beforeEach(() => {
    // Reset localStorage zodat elke test geïsoleerd draait.
    window.localStorage.clear();
});

describe("CartService", () => {
    // Coverage-doel: berekening van de totale prijs van de winkelmand.
    test("getTotalPrice returns sum of all game prices", () => {
        // Arrange: zet testdata klaar
        const cartService: CartService = new CartService();
        cartService.addItem(createGame(10, "Elden Ring", 59.99));
        cartService.addItem(createGame(20, "Forza Horizon", 39.99));

        // Act: voer de methode uit
        const totalPrice: number = cartService.getTotalPrice();

        // Assert: controleer het resultaat
        // toBeCloseTo voorkomt problemen met floating-point afronding bij geldwaarden.
        expect(totalPrice).toBeCloseTo(99.98, 2);
    });

    // Coverage-doel: volledig legen van de winkelmand (bijv. na checkout/logout).
    test("clearItems removes all cart products", () => {
        // Arrange: zet testdata klaar
        const cartService: CartService = new CartService();
        cartService.addItem(createGame(10, "Elden Ring"));
        cartService.addItem(createGame(20, "Forza Horizon"));

        // Act: voer de methode uit
        cartService.clearItems();

        // Assert: controleer data en afgeleide totalen
        // Zo blijft de teller in de UI consistent.
        expect(cartService.getItems()).toHaveLength(0);
        expect(cartService.getTotalItems()).toBe(0);
        expect(cartService.getTotalPrice()).toBe(0);
    });
});
