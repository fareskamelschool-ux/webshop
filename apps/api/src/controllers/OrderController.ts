import { Request, Response } from "express";
import { CreateOrderInput, OrderService } from "@api/services/OrderService";

/**
 * Handles order creation endpoints.
 */
export class OrderController {
    private readonly _orderService: OrderService = new OrderService();

    public async createOrder(req: Request, res: Response): Promise<void> {
        try {
            const { customerName, customerEmail, totalPrice, items } = req.body as CreateOrderInput;

            if (!customerName || !customerEmail || !totalPrice) {
                res.status(400).json({ message: "customerName, customerEmail en totalPrice zijn verplicht." });

                return;
            }

            const orderId: number = await this._orderService.createOrder({
                customerName,
                customerEmail,
                totalPrice,
                customerId: req.userId,
                items,
            });

            res.status(201).json({ orderId });
        }
        catch (error: unknown) {
            console.error(error);
            res.status(500).json({ message: "Order aanmaken mislukt." });
        }
    }
}
