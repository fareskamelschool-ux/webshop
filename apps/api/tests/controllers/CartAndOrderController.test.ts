import { beforeEach, describe, expect, MockInstance, test, vi } from "vitest";
import {
    createMockRequest,
    createMockResponse,
    MockRequest,
    MockResponse
} from "../__helpers__/express.helpers";

import { CartController } from "@api/controllers/CartController";
import { OrderController } from "@api/controllers/OrderController";
import { CartService, CartSummary } from "@api/services/CartService";
import { OrderService } from "@api/services/OrderService";

beforeEach(() => {
    // Houd tests onafhankelijk: geen mock-state tussen testcases laten lekken.
    vi.clearAllMocks();
    vi.resetAllMocks();
});

describe("CartController", () => {
    test("removeItem returns updated cart summary", () => {
        // Arrange: zet testdata en mocks klaar
        const cartController: CartController = new CartController();
        const cartAfterRemoval: CartSummary = {
            items: [],
            totalItems: 0,
            totalPrice: 0,
        };
        // Unit-test focus: service is gemockt, dus we testen alleen controller-gedrag.
        const removeItemSpy: MockInstance<CartService["removeItem"]> = vi
            .spyOn(CartService.prototype, "removeItem")
            .mockReturnValue(cartAfterRemoval);

        const request: MockRequest = createMockRequest({
            userId: 116,
            params: {
                gameId: "10",
            },
        });
        const response: MockResponse = createMockResponse();

        // Act: voer de methode uit
        cartController.removeItem(request, response);

        // Assert: controleer service-call en HTTP-response
        // Contract-check: juiste service-aanroep + HTTP 200 payload.
        expect(removeItemSpy).toHaveBeenCalledWith(116, 10);
        expect(response.statusCode).toBe(200);
        expect(response._getJSONData()).toEqual(cartAfterRemoval);
    });
});

describe("OrderController", () => {
    test("createOrder returns created order id", async () => {
        // Arrange: zet testdata en mocks klaar
        const orderController: OrderController = new OrderController();
        // Mocking voorkomt databasewerk en maakt de test voorspelbaar.
        const createOrderSpy: MockInstance<OrderService["createOrder"]> = vi
            .spyOn(OrderService.prototype, "createOrder")
            .mockResolvedValue(1337);

        const request: MockRequest = createMockRequest({
            userId: 116,
            body: {
                customerName: "Kerim",
                customerEmail: "kerim@example.com",
                totalPrice: 59.99,
                items: [
                    {
                        gameId: 10,
                        productName: "Elden Ring",
                        quantity: 1,
                        unitPrice: 59.99,
                    },
                ],
            },
        });
        const response: MockResponse = createMockResponse();

        // Act: voer de methode uit
        await orderController.createOrder(request, response);

        // Assert: controleer zowel service-input als API-output
        // We valideren hier mapping naar service-input en status/body van de response.
        expect(createOrderSpy).toHaveBeenCalledWith({
            customerName: "Kerim",
            customerEmail: "kerim@example.com",
            totalPrice: 59.99,
            customerId: 116,
            items: [
                {
                    gameId: 10,
                    productName: "Elden Ring",
                    quantity: 1,
                    unitPrice: 59.99,
                },
            ],
        });
        expect(response.statusCode).toBe(201);
        expect(response._getJSONData()).toEqual({ orderId: 1337 });
    });
});
