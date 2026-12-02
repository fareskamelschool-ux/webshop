import { beforeEach, describe, expect, test, vi } from "vitest";
import { createTestApp, TestApp, TestResponse } from "./__helpers__/express.helpers";

import { app } from "@api/index";
import { AccountService } from "@api/services/AccountService";
import { AuthService } from "@api/services/AuthService";
import { GameService } from "@api/services/GameService";
import { PriceService } from "@api/services/PriceService";
import { ProductReviewService } from "@api/services/ProductReviewService";
import { SessionService } from "@api/services/SessionService";
import { CartSummary } from "@api/services/CartService";
import {
    CustomerOrderDetail,
    CustomerOrderSummary,
    CustomerProfile,
    LoginResponse,
    WelcomeResponse
} from "@shared/types";

beforeEach(() => {
    // Clear and reset all mocks
    vi.clearAllMocks();
    vi.resetAllMocks();
});

describe("Routes", () => {
    test("GET /products/:id returns the database price when it is available", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(GameService.prototype, "getGameById").mockResolvedValue({
            gameId: 10,
            sku: "SKU-10",
            title: "Test Game",
            description: "Test description",
            price: 19.99,
            stock: 5,
            image: "https://example.com/image.jpg",
            url: "https://example.com/game",
            rating: null,
            ageRating: "12+",
            isBestseller: 0,
            isOnSale: 0,
        });

        const priceServiceSpy: ReturnType<typeof vi.spyOn> = vi.spyOn(PriceService.prototype, "getPriceForProduct").mockResolvedValue({
            amount: 24.99,
            currency: "EURO",
            validUntil: "2026-05-14T13:00:05.145+00:00",
            isFallback: false,
        });

        const response: TestResponse = await testApp
            .get("/products/10")
            .send();

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
            gameId: 10,
            price: 19.99,
            priceCurrency: "EURO",
            priceValidUntil: null,
            hasFallbackPrice: false,
        });
        expect(priceServiceSpy).not.toHaveBeenCalled();
    });

    test("GET /products/:id uses the price service when the database price is missing", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(GameService.prototype, "getGameById").mockResolvedValue({
            gameId: 10,
            sku: "SKU-10",
            title: "Test Game",
            description: "Test description",
            price: 0,
            stock: 5,
            image: "https://example.com/image.jpg",
            url: "https://example.com/game",
            rating: null,
            ageRating: "12+",
            isBestseller: 0,
            isOnSale: 0,
        });

        const priceServiceSpy: ReturnType<typeof vi.spyOn> = vi.spyOn(PriceService.prototype, "getPriceForProduct").mockResolvedValue({
            amount: 24.99,
            currency: "EURO",
            validUntil: "2026-05-14T13:00:05.145+00:00",
            isFallback: true,
        });

        const response: TestResponse = await testApp
            .get("/products/10")
            .send();

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
            gameId: 10,
            price: 24.99,
            priceCurrency: "EURO",
            priceValidUntil: "2026-05-14T13:00:05.145+00:00",
            hasFallbackPrice: true,
        });
        expect(priceServiceSpy).toHaveBeenCalledWith(10, 0);
    });

    test("POST /products/reviews returns 401 when no session is provided", async () => {
        const testApp: TestApp = createTestApp(app);

        const response: TestResponse = await testApp
            .post("/products/reviews")
            .send({
                gameId: 10,
                rating: 5,
                description: "Top game!",
            });

        expect(response.status).toBe(401);
    });

    test("POST /products/reviews returns 403 when the user did not purchase the game", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(44);
        vi.spyOn(ProductReviewService.prototype, "hasCustomerPurchasedGame").mockResolvedValue(false);

        const response: TestResponse = await testApp
            .post("/products/reviews")
            .set({
                "x-session": "customer-session",
            })
            .send({
                gameId: 10,
                rating: 5,
                description: "Top game!",
            });

        expect(response.status).toBe(403);
    });

    test("POST /products/reviews returns 409 when the user already reviewed the game", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(44);
        vi.spyOn(ProductReviewService.prototype, "hasCustomerPurchasedGame").mockResolvedValue(true);
        vi.spyOn(ProductReviewService.prototype, "hasCustomerReviewedGame").mockResolvedValue(true);

        const response: TestResponse = await testApp
            .post("/products/reviews")
            .set({
                "x-session": "customer-session",
            })
            .send({
                gameId: 10,
                rating: 4,
                description: "Nog steeds goed.",
            });

        expect(response.status).toBe(409);
    });

    test("POST /products/reviews returns 201 when the review is created", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(44);
        vi.spyOn(ProductReviewService.prototype, "hasCustomerPurchasedGame").mockResolvedValue(true);
        vi.spyOn(ProductReviewService.prototype, "hasCustomerReviewedGame").mockResolvedValue(false);
        vi.spyOn(ProductReviewService.prototype, "createReview").mockResolvedValue({
            reviewId: 501,
            customerId: 44,
            gameId: 10,
            description: "Heel tof spel.",
            rating: 5,
            reviewDate: "2026-05-12T10:30:00.000Z",
        });

        const response: TestResponse = await testApp
            .post("/products/reviews")
            .set({
                "x-session": "customer-session",
            })
            .send({
                gameId: 10,
                rating: 5,
                description: "Heel tof spel.",
            });

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject({
            review: {
                reviewId: 501,
                customerId: 44,
                gameId: 10,
                rating: 5,
            },
        });
    });

    test("GET /account/profile returns the authenticated customer profile", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(44);
        vi.spyOn(AccountService.prototype, "getProfileByCustomerId").mockResolvedValue({
            customerId: 44,
            name: "Player One",
            email: "player@example.com",
            address: "Kerkstraat 12",
            postalCode: "1234 AB",
            city: "Amsterdam",
            loyaltyPoints: 120,
        });

        const response: TestResponse = await testApp
            .get("/account/profile")
            .set({
                "x-session": "customer-session",
            })
            .send();

        expect(response.status).toBe(200);
        const responseBody: CustomerProfile = response.body as CustomerProfile;
        expect(responseBody).toMatchObject({
            customerId: 44,
            name: "Player One",
            email: "player@example.com",
            address: "Kerkstraat 12",
            postalCode: "1234 AB",
            city: "Amsterdam",
            loyaltyPoints: 120,
        });
    });

    test("GET /account/profile returns 401 when no session is provided", async () => {
        const testApp: TestApp = createTestApp(app);

        const response: TestResponse = await testApp
            .get("/account/profile")
            .send();

        expect(response.status).toBe(401);
    });

    test("GET /account/orders returns historical orders for the authenticated customer", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(44);
        vi.spyOn(AccountService.prototype, "getOrderHistoryByCustomerId").mockResolvedValue([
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
        ]);

        const response: TestResponse = await testApp
            .get("/account/orders")
            .set({
                "x-session": "customer-session",
            })
            .send();

        const responseBody: CustomerOrderSummary[] = response.body as CustomerOrderSummary[];
        expect(response.status).toBe(200);
        expect(responseBody).toHaveLength(2);
        expect(responseBody[0].orderNumber).toBe("ORD-102");
        expect(responseBody[0].status).toBe("paid");
    });

    test("GET /account/orders returns 401 when no session is provided", async () => {
        const testApp: TestApp = createTestApp(app);

        const response: TestResponse = await testApp
            .get("/account/orders")
            .send();

        expect(response.status).toBe(401);
    });

    test("GET /account/orders/:orderId returns order details for the authenticated customer", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(44);
        vi.spyOn(AccountService.prototype, "getOrderDetailsByCustomerId").mockResolvedValue({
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
        });

        const response: TestResponse = await testApp
            .get("/account/orders/102")
            .set({
                "x-session": "customer-session",
            })
            .send();

        const responseBody: CustomerOrderDetail = response.body as CustomerOrderDetail;
        expect(response.status).toBe(200);
        expect(responseBody.orderNumber).toBe("ORD-102");
        expect(responseBody.lines).toHaveLength(1);
        expect(responseBody.lines[0].productName).toBe("Elden Ring");
    });

    test("GET /account/orders/:orderId returns 400 for invalid order ids", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(44);

        const response: TestResponse = await testApp
            .get("/account/orders/not-a-number")
            .set({
                "x-session": "customer-session",
            })
            .send();

        const responseBody: { message: string } = response.body as { message: string };
        expect(response.status).toBe(400);
        expect(responseBody.message).toBe("Ongeldig bestelnummer.");
    });

    test("POST /auth/login returns a session for valid credentials", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(AuthService.prototype, "login").mockResolvedValue({
            sessionId: "session-abc",
            customer: {
                customerId: 44,
                email: "player@example.com",
                name: "Player One",
            },
        });

        const response: TestResponse = await testApp
            .post("/auth/login")
            .send({
                email: "player@example.com",
                password: "super-secret",
            });

        const responseBody: LoginResponse = response.body as LoginResponse;
        expect(response.status).toBe(200);
        expect(responseBody.sessionId).toBe("session-abc");
        expect(responseBody.customer.email).toBe("player@example.com");
        expect(response.headers["set-cookie"]).toBeTruthy();
        expect(response.headers["set-cookie"][0]).toContain("Max-Age=3600");
    });

    test("POST /auth/login returns a friendly error for invalid credentials", async () => {
        const testApp: TestApp = createTestApp(app);

        const response: TestResponse = await testApp
            .post("/auth/login")
            .send({
                email: "",
                password: "",
            });

        const responseBody: { message: string } = response.body as { message: string };
        expect(response.status).toBe(400);
        expect(responseBody.message).toBe("Email en wachtwoord zijn verplicht.");
    });

    test("/welcome returns default text", async () => {
        // Arrange
        const testApp: TestApp = createTestApp(app);

        // Act
        const response: TestResponse = await testApp
            .get("/welcome")
            .send();

        // Assert
        expect(response.status).toBe(200);

        const responseJson: WelcomeResponse = response.body as WelcomeResponse;
        expect(responseJson.message).toBe("Hello world!");
    });

    test("/welcome returns user specific text", async () => {
        // Arrange
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(1337);

        // Act
        const response: TestResponse = await testApp
            .get("/welcome")
            .set({
                "x-session": "test-session",
            })
            .send();

        // Assert
        expect(response.status).toBe(200);

        const responseJson: WelcomeResponse = response.body as WelcomeResponse;
        expect(responseJson.message).toBe("Hello 1337!");
    });

    test("DELETE /cart/:gameId removes an item from the authenticated user's cart", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(2001);
        vi.spyOn(GameService.prototype, "getGameById").mockResolvedValue({
            gameId: 10,
            sku: "SKU-10",
            title: "Test Game",
            description: "Test description",
            price: 19.99,
            stock: 5,
            image: "https://example.com/image.jpg",
            url: "https://example.com/game",
            rating: null,
            ageRating: "12+",
            isBestseller: 0,
            isOnSale: 0,
        });

        await testApp
            .post("/cart/add")
            .set({
                "x-session": "test-session",
            })
            .send({
                gameId: 10,
                quantity: 1,
            });

        const response: TestResponse = await testApp
            .delete("/cart/10")
            .set({
                "x-session": "test-session",
            })
            .send();

        const responseBody: CartSummary = response.body as CartSummary;
        expect(response.status).toBe(200);
        expect(responseBody.items).toEqual([]);
        expect(responseBody.totalItems).toBe(0);
        expect(responseBody.totalPrice).toBe(0);
    });

    test("POST /cart/add returns 409 when quantity is higher than one", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(2001);

        const response: TestResponse = await testApp
            .post("/cart/add")
            .set({
                "x-session": "test-session",
            })
            .send({
                gameId: 10,
                quantity: 2,
            });

        const responseBody: { message: string } = response.body as { message: string };
        expect(response.status).toBe(409);
        expect(responseBody.message).toBe("Digital products can only be added once.");
    });

    test("DELETE /cart/:gameId returns 404 when the cart item does not exist", async () => {
        const testApp: TestApp = createTestApp(app);

        vi.spyOn(SessionService.prototype, "getUserIdBySession").mockResolvedValue(2002);

        const response: TestResponse = await testApp
            .delete("/cart/999")
            .set({
                "x-session": "missing-cart-item-session",
            })
            .send();

        const responseBody: { message: string } = response.body as { message: string };
        expect(response.status).toBe(404);
        expect(responseBody.message).toBe("Item not found in cart.");
    });
});
