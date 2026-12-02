import { Request, Response } from "express";
import { PaymentService, PaymentVerificationResult } from "../services/PaymentService";

/**
 * Handles payment creation and verification endpoints.
 */
export class PaymentController {
    private paymentService: PaymentService = new PaymentService();

    // POST /payment/create
    /**
     * Creates a PSP payment for an existing order and returns a checkout URL.
     *
     * @param req - Express request containing order and redirect data.
     * @param res - Express response used to return status and payload.
     * @returns Resolves when the response has been sent.
     */
    public async createPayment(req: Request, res: Response): Promise<void> {
        try {
            // Haalt de data uit de body die vanuit de checkout pagina wordt gestuurd.
            const { orderId, amount, redirectUrl } = req.body as {
                orderId: number;
                amount: number;
                redirectUrl: string;
            };

            // Simpele check: zonder deze velden kunnen we geen betaling starten.
            if (!orderId || !amount || !redirectUrl) {
                res.status(400).json({ message: "orderId, amount en redirectUrl zijn verplicht." });

                return;
            }

            // Maakt een betaling aan bij de payment service en krijgt een transactionId terug.
            const transactionId: string = await this.paymentService.createPayment(orderId, amount, redirectUrl);
            // Bouwt de checkout URL waar de gebruiker naartoe moet om te betalen.
            const checkoutUrl: string = this.paymentService.getCheckoutUrl(transactionId);

            // Stuurt de frontend terug met transactionId + checkoutUrl.
            res.status(201).json({ transactionId, checkoutUrl });
        }
        catch (error) {
            console.error(error);
            // Algemene fallback als er iets misgaat in de payment flow.
            res.status(500).json({ message: "Betaling aanmaken mislukt." });
        }
    }

    // GET /payment/verify?orderId=1337
    /**
     * Verifies PSP payment status for an order and returns the normalized result.
     *
     * @param res - Express response used to return status and payload.
     * @returns Resolves when the response has been sent.
     */
    public async verifyPayment(req: Request, res: Response): Promise<void> {
        try {
            // Leest orderId uit de querystring en zet die om naar een nummer.
            const orderId: number = Number.parseInt(req.query.orderId as string, 10);

            // Stop meteen als orderId geen geldig getal is.
            if (!Number.isFinite(orderId)) {
                res.status(400).json({ message: "Ongeldig orderId." });

                return;
            }

            // Checkt via de service of de betaling echt is afgerond.
            const verification: PaymentVerificationResult = await this.paymentService.verifyPayment(orderId);

            // Geeft de betaalstatus terug aan de frontend/bevestigingspagina.
            res.status(200).json({
                orderId,
                status: verification.status,
                orderNumber: verification.orderNumber,
                loyaltyPointsEarned: verification.loyaltyPointsEarned,
            });
        }
        catch (error) {
            console.error(error);
            // Algemene fallback als statuscontrole mislukt.
            res.status(500).json({ message: "Betaalstatus ophalen mislukt." });
        }
    }
}
