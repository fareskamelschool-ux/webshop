import type { CartSummary } from "@api/services/CartService";

@Interface
export abstract class ICartService {
    public abstract addItem(userId: number, gameId: number, quantity: number): Promise<CartSummary>;
    public abstract getCart(userId: number): CartSummary;
    public abstract removeItem(userId: number, gameId: number): CartSummary;
}
