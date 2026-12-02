import { AccountError, AccountService } from "@api/services/AccountService";
import { CustomerOrderDetail, CustomerOrderSummary, CustomerProfile } from "@shared/types";
import { Request, Response } from "express";

/**
 * Handles authenticated account endpoints.
 */
export class AccountController {
    private readonly _accountService: AccountService = new AccountService();

    /**
     * Returns the current authenticated customer's profile.
     */
    public async getProfile(req: Request, res: Response): Promise<void> {
        if (!req.userId) {
            res.status(401).end();

            return;
        }

        try {
            const profile: CustomerProfile = await this._accountService.getProfileByCustomerId(req.userId);
            res.status(200).json(profile);
        }
        catch (error: unknown) {
            if (error instanceof AccountError) {
                res.status(error.statusCode).json({ message: error.message });

                return;
            }

            res.status(500).json({ message: "Klantprofiel laden mislukt. Probeer het later opnieuw." });
        }
    }

    /**
     * Returns historical orders for the current authenticated customer.
     */
    public async getOrders(req: Request, res: Response): Promise<void> {
        if (!req.userId) {
            res.status(401).end();

            return;
        }

        try {
            const orders: CustomerOrderSummary[] = await this._accountService.getOrderHistoryByCustomerId(req.userId);
            res.status(200).json(orders);
        }
        catch (error: unknown) {
            if (error instanceof AccountError) {
                res.status(error.statusCode).json({ message: error.message });

                return;
            }

            res.status(500).json({ message: "Besteloverzicht laden mislukt. Probeer het later opnieuw." });
        }
    }

    /**
     * Returns one historical order including order lines for the authenticated customer.
     */
    public async getOrderDetails(req: Request, res: Response): Promise<void> {
        if (!req.userId) {
            res.status(401).end();

            return;
        }

        const rawOrderId: string = Array.isArray(req.params.orderId) ? req.params.orderId[0] ?? "" : req.params.orderId;
        const orderId: number = Number.parseInt(rawOrderId, 10);

        if (!Number.isFinite(orderId)) {
            res.status(400).json({ message: "Ongeldig bestelnummer." });

            return;
        }

        try {
            const order: CustomerOrderDetail = await this._accountService.getOrderDetailsByCustomerId(req.userId, orderId);
            res.status(200).json(order);
        }
        catch (error: unknown) {
            if (error instanceof AccountError) {
                res.status(error.statusCode).json({ message: error.message });

                return;
            }

            res.status(500).json({ message: "Bestelling laden mislukt. Probeer het later opnieuw." });
        }
    }
}
