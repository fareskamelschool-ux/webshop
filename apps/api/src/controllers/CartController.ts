import { Request, Response } from "express";
import { CartError, CartService, CartSummary } from "@api/services/CartService";
import { ICartService } from "@api/interfaces/ICartService";

/**
 * Handles authenticated cart endpoints.
 */
export class CartController {
    private readonly _cartService: ICartService = new CartService();

    public async addItem(req: Request, res: Response): Promise<void> {
        const body: { gameId?: number; quantity?: number } = req.body as { gameId?: number; quantity?: number };
        const gameId: number = Number.parseInt(String(body.gameId), 10);
        const quantity: number = body.quantity === undefined ? 1 : Number.parseInt(String(body.quantity), 10);

        if (!Number.isFinite(gameId)) {
            res.status(400).json({ message: "Invalid game ID." });

            return;
        }

        if (!Number.isFinite(quantity) || quantity <= 0) {
            res.status(400).json({ message: "Invalid quantity." });

            return;
        }

        try {
            const cart: CartSummary = await this._cartService.addItem(req.userId!, gameId, quantity);
            res.status(200).json(cart);
        }
        catch (error: unknown) {
            if (error instanceof CartError) {
                res.status(error.statusCode).json({ message: error.message });

                return;
            }

            res.status(500).json({ message: "Unable to add item to cart." });
        }
    }

    public getCart(req: Request, res: Response): void {
        const cart: CartSummary = this._cartService.getCart(req.userId!);
        res.status(200).json(cart);
    }

    public removeItem(req: Request, res: Response): void {
        const rawGameId: string = Array.isArray(req.params.gameId) ? req.params.gameId[0] ?? "" : req.params.gameId;
        const gameId: number = Number.parseInt(rawGameId, 10);

        if (!Number.isFinite(gameId)) {
            res.status(400).json({ message: "Invalid game ID." });

            return;
        }

        try {
            const cart: CartSummary = this._cartService.removeItem(req.userId!, gameId);
            res.status(200).json(cart);
        }
        catch (error: unknown) {
            if (error instanceof CartError) {
                res.status(error.statusCode).json({ message: error.message });

                return;
            }

            res.status(500).json({ message: "Unable to remove item from cart." });
        }
    }
}
