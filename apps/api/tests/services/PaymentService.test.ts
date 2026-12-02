import { beforeEach, describe, expect, test, vi } from "vitest";
import { createMockDatabaseService, MockDatabaseService } from "../__helpers__/databaseService.helpers";
import { PaymentService, PaymentVerificationResult } from "@api/services/PaymentService";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    fetchMock.resetMocks();
});

describe("PaymentService", () => {
    // Test suite voor de PaymentService klasse
    test("verifyPayment returns status and exact order number when payment is paid", async () => {
        // ---- ARRANGE ----
        // Maak een nieuwe instantie van de PaymentService aan
        const paymentService: PaymentService = new PaymentService();

        // Maak een nep-database service aan (zodat we geen echte DB nodig hebben)
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();

        // Stel in wat de database teruggeeft bij elke query (op volgorde):
        mockDatabaseService.query
            // Query 1: Haal orderdata op via order_id
            // Geeft 1 rij terug met transactie- en klantgegevens
            .mockResolvedValueOnce([
                {
                    transaction_id: "tx-123", // PSP transactie ID
                    order_number: "ORD-20260513-ABC", // Leesbaar ordernummer
                    customer_id: 44, // Klant die de bestelling plaatste
                    total_price: "49.95", // Totaalprijs als string (komt zo uit MySQL)
                    loyalty_points_earned: "0", // Nog geen punten toegekend
                },
            ])
            // Query 2: UPDATE payment SET status = 'paid' ...
            .mockResolvedValueOnce({ affectedRows: 1 })

            // Query 3: UPDATE orders SET status = 'paid' ...
            .mockResolvedValueOnce({ affectedRows: 1 })

            // Query 4: UPDATE customer SET loyalty_points = loyalty_points + ? ...
            .mockResolvedValueOnce({ affectedRows: 1 })

            // Query 5: UPDATE orders SET loyalty_points_earned = ? ...
            .mockResolvedValueOnce({ affectedRows: 1 });

        // Simuleer de PSP API response — betaling is geslaagd
        fetchMock.mockResponseOnce(JSON.stringify({
            status: "paid",
        }));

        // Act
        const result: PaymentVerificationResult = await paymentService.verifyPayment(123);

        // Assert
        expect(result).toEqual({
            status: "paid",
            orderNumber: "ORD-20260513-ABC",
            loyaltyPointsEarned: 49,
        });
        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            1,
            expect.anything(),
            expect.stringContaining("o.loyalty_points_earned"),
            [123]
        );
        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            2,
            expect.anything(),
            "UPDATE payment SET status = ?, payment_date = NOW() WHERE order_id = ?",
            ["paid", 123]
        );
        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            3,
            expect.anything(),
            "UPDATE orders SET status = 'paid' WHERE order_id = ?",
            [123]
        );
        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            4,
            expect.anything(),
            "UPDATE customer SET loyalty_points = loyalty_points + ? WHERE customer_id = ?",
            [49, 44]
        );
        expect(mockDatabaseService.query).toHaveBeenNthCalledWith(
            5,
            expect.anything(),
            "UPDATE orders SET loyalty_points_earned = ? WHERE order_id = ?",
            [49, 123]
        );
        expect(fetchMock).toHaveBeenCalledWith(
            "https://psp.api.lucastars.hbo-ict.cloud/payments/tx-123",
            expect.objectContaining({
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
                headers: expect.objectContaining({
                    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
                    Authorization: expect.stringContaining("Bearer "),
                }),
            })
        );
        // eslint-disable-next-line @typescript-eslint/unbound-method
        expect(mockDatabaseService.poolConnection.release).toHaveBeenCalledTimes(1);
    });

    // Deze test checkt de verifyPayment methode
    test("verifyPayment falls back to ORD-orderId when order number is missing", async () => {
        // Arrange
        const paymentService: PaymentService = new PaymentService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query
            .mockResolvedValueOnce([
                {
                    transaction_id: "tx-777",
                    order_number: null,
                    customer_id: null,
                    total_price: "0",
                    loyalty_points_earned: "0",
                },
            ])
            .mockResolvedValueOnce({
                affectedRows: 1,
            });
        fetchMock.mockResponseOnce(JSON.stringify({
            status: "open",
        }));

        // Act
        const result: PaymentVerificationResult = await paymentService.verifyPayment(777);

        // Assert
        expect(result).toEqual({
            status: "open",
            orderNumber: "ORD-777",
            loyaltyPointsEarned: 0,
        });
        expect(mockDatabaseService.query).toHaveBeenCalledTimes(2);
        // eslint-disable-next-line @typescript-eslint/unbound-method
        expect(mockDatabaseService.poolConnection.release).toHaveBeenCalledTimes(1);
    });

    // Deze test checkt de getCheckoutUrl methode
    test("getCheckoutUrl geeft de juiste checkout URL terug voor een gegeven transactionId", () => {
        // Arrange
        const paymentService: PaymentService = new PaymentService();
        const transactionId: string = "txn-abc123";

        // Act
        const url: string = paymentService.getCheckoutUrl(transactionId);

        // Assert
        expect(url).toBe("https://psp.api.lucastars.hbo-ict.cloud/checkout/txn-abc123");
    });

    // Deze test checkt de verifyPayment methode
    test("verifyPayment gooit een error als er geen betaling gevonden wordt voor het gegeven orderId", async () => {
        // Arrange
        const paymentService: PaymentService = new PaymentService();
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        mockDatabaseService.query.mockResolvedValueOnce([]); // lege array = geen betaling gevonden

        // Act
        // Assert
        await expect(paymentService.verifyPayment(999)).rejects.toThrow("Geen betaling gevonden voor dit order");
        // eslint-disable-next-line @typescript-eslint/unbound-method
        expect(mockDatabaseService.poolConnection.release).toHaveBeenCalledTimes(1);
    });
});
