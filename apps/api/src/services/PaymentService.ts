import { DatabaseService } from "./DatabaseService";
import { ResultSetHeader } from "mysql2";
import { PoolConnection } from "mysql2/promise";
import { PaymentCreateRequest, PaymentCreateResponse, PaymentGetResponse } from "../interfaces/psp.interfaces";

const PSP_BASE_URL: string = "https://psp.api.lucastars.hbo-ict.cloud";
const API_KEY: string = "pb4se2526_team25-dev";

export type PaymentVerificationResult = {
    status: string;
    orderNumber: string;
    loyaltyPointsEarned: number;
};

type PaymentLookupRow = {
    transaction_id: string;
    order_number: string | null;
    customer_id: number | null;
    total_price: number | string | null;
    loyalty_points_earned: number | string | null;
};

/**
 * Handles PSP communication and local payment/order state synchronization.
 */
export class PaymentService {
    // class is blauwdruk die structuur van een object vastlegt
    private db: DatabaseService = new DatabaseService(); // new db service is de object nu bv

    /**
     * Creates a payment at the PSP and stores a pending payment row locally.
     *
     * @param orderId - Local order identifier.
     * @param amount - Total payment amount in EUR.
     * @param redirectUrl - Frontend return URL used after checkout.
     * @returns PSP transaction identifier.
     */
    public async createPayment(orderId: number, amount: number, redirectUrl: string): Promise<string> {
        const connection: PoolConnection = await this.db.openConnection();
        // opent de database connectie

        try {
            const body: PaymentCreateRequest = {
                currency: "EUR",
                value: amount,
                description: `Order #${orderId}`,
                redirectUrl: `${redirectUrl}?orderId=${orderId}`,
            };
            // De redirectUrl is waar de gebruiker naartoe gaat na de betaling.
            // Er wordt ?orderId= achter gezet zodat verifyPayment later weet welke order het is.

            const response: Response = await fetch(`${PSP_BASE_URL}/payments`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${API_KEY}`,
                },
                body: JSON.stringify(body),
            }); // De externe betaalprovider (LucaStars) krijgt het verzoek.

            if (!response.ok) {
                throw new Error(`PSP fout: ${response.status}`);
            }

            const data: PaymentCreateResponse = await response.json() as PaymentCreateResponse;
            const transactionId: string = data.transactionId;

            await this.db.query<ResultSetHeader>(
                // hier word het opgeslagen in de db status is hier pending
                connection,
                `INSERT INTO payment (order_id, amount, status, transaction_id, method)
                 VALUES (?, ?, 'pending', ?, 'PSP')`,
                [orderId, amount, transactionId]
            );

            return transactionId;
        }
        finally {
            connection.release();
        }
    }

    /**
     * Verifies payment status at the PSP and updates local payment/order records.
     *
     * @param orderId - Local order identifier to verify.
     * @returns Normalized payment result with status, order number, and earned loyalty points.
     */
    // hier start de verify payment
    public async verifyPayment(orderId: number): Promise<PaymentVerificationResult> {
        const connection: PoolConnection = await this.db.openConnection();

        try {
            const rows: PaymentLookupRow[] = await this.db.query<PaymentLookupRow[]>(
                connection,
                // opent db connectie weer en haalt de bestelling op
            `SELECT
                p.transaction_id,
                o.order_number,
                o.customer_id,
                o.total_price,
                o.loyalty_points_earned
             FROM payment p
             LEFT JOIN orders o ON o.order_id = p.order_id
             WHERE p.order_id = ?`,
            [orderId]
            );
            // Je haalt betalingsinformatie op uit twee tabellen tegelijk — payment en orders
            // — en koppelt ze aan elkaar via order_id.

            if (rows.length === 0) { // dit is een stricte vergelijking
                // Controleer of er een betaling gevonden is in de database.
                // Als dat niet zo is, gooi dan een fout zodat de code niet verder loopt met een lege waarde.
                throw new Error("Geen betaling gevonden voor dit order");
            }

            const order: PaymentLookupRow = rows[0]; // pakt eerste rij db en zet hem in order
            const transactionId: string = order.transaction_id;

            const response: Response = await fetch(`${PSP_BASE_URL}/payments/${transactionId}`, {
                headers: {
                    Authorization: `Bearer ${API_KEY}`,
                },
            }); // hier vraagt ie aan de psp wat de status is dmv een get request
            // er staat geen methode dus dit is altijd GET

            if (!response.ok) {
                throw new Error(`PSP fout: ${response.status}`);
            } // als response niet oke is gooi nog een fout code

            const data: PaymentGetResponse = await response.json() as PaymentGetResponse;
            const status: string = data.status.trim().toLowerCase();

            await this.db.query(
                connection,
                // hier word de betaling geupdate
                "UPDATE payment SET status = ?, payment_date = NOW() WHERE order_id = ?",
                [status, orderId]
            );

            let loyaltyPointsEarned: number = this.normalizeNumber(order.loyalty_points_earned);

            if (this.isSuccessfulPaymentStatus(status)) {
                await this.db.query(
                    connection,
                    "UPDATE orders SET status = 'paid' WHERE order_id = ?",
                    [orderId]
                );

                const customerId: number = this.normalizeNumber(order.customer_id);
                const alreadyReceivedPoints: boolean = loyaltyPointsEarned > 0;

                if (customerId > 0 && !alreadyReceivedPoints) {
                    loyaltyPointsEarned = this.calculateLoyaltyPoints(this.normalizeNumber(order.total_price));

                    await this.db.query(
                        connection,
                        "UPDATE customer SET loyalty_points = loyalty_points + ? WHERE customer_id = ?",
                        [loyaltyPointsEarned, customerId]
                    );

                    await this.db.query(
                        connection,
                        "UPDATE orders SET loyalty_points_earned = ? WHERE order_id = ?",
                        [loyaltyPointsEarned, orderId]
                    );
                }
            }

            return {
                status,
                orderNumber: this.normalizeOrderNumber(order.order_number, orderId),
                loyaltyPointsEarned,
            };
        }
        finally {
            connection.release();
        }
    }

    /**
     * Builds the public PSP checkout URL for a transaction.
     *
     * @param transactionId - PSP transaction identifier.
     * @returns Public PSP checkout URL.
     */
    // Klant wordt hierheen gestuurd na aanmaken betaling
    public getCheckoutUrl(transactionId: string): string {
        return `${PSP_BASE_URL}/checkout/${transactionId}`;
    }

    /**
     * Calculates loyalty points from the paid order amount.
     *
     * @param totalPrice - Paid order total.
     * @returns Rounded-down loyalty points amount.
     */
    private calculateLoyaltyPoints(totalPrice: number): number {
        return Math.floor(totalPrice);
    }

    /**
     * Checks whether a PSP status means the order was paid successfully.
     *
     * @param status - Normalized PSP payment status.
     * @returns `true` when payment status indicates success.
     */
    private isSuccessfulPaymentStatus(status: string): boolean {
        return ["paid", "success", "succeeded", "completed"].includes(status);
    }

    /**
     * Converts database number values to a safe number.
     *
     * @param value - Raw database value that may be number, string, or null.
     * @returns Parsed finite number or `0`.
     */
    private normalizeNumber(value: number | string | null): number {
        if (typeof value === "number" && Number.isFinite(value)) {
            return value;
        }

        const parsedValue: number = Number.parseFloat(String(value ?? 0));

        return Number.isFinite(parsedValue) ? parsedValue : 0;
    }

    /**
     * Returns a normalized order number with a deterministic fallback.
     *
     * @param orderNumber - Order number from the database.
     * @param orderId - Local order identifier used for fallback.
     * @returns Existing order number or generated fallback format.
     */
    private normalizeOrderNumber(orderNumber: string | null, orderId: number): string {
        const normalizedOrderNumber: string = orderNumber?.trim() ?? "";

        if (normalizedOrderNumber.length > 0) {
            return normalizedOrderNumber;
        }

        return `ORD-${orderId}`;
    }
}
