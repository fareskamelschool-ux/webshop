import { ICartService } from "@api/interfaces/ICartService";
import { Game, GameService } from "./GameService";

export type CartItem = {
    gameId: number;
    title: string;
    description: string;
    price: number;
    image: string | null;
    quantity: number;
};

export type CartSummary = {
    items: CartItem[];
    totalItems: number;
    totalPrice: number;
};

export class CartError extends Error {
    public readonly statusCode: number;

    public constructor(statusCode: number, message: string) {
        super(message);
        this.name = "CartError";
        this.statusCode = statusCode;
    }
}

/**
 * API-side cart service that keeps carts in-memory per user.
 * This keeps the API contract stable until persistent cart storage is added.
 */
export class CartService implements ICartService {
    private readonly _gameService: GameService = new GameService();
    private readonly _cartsByUserId: Map<number, CartItem[]> = new Map<number, CartItem[]>();
    private static readonly MaxDigitalQuantityPerGame: number = 1;

    public async addItem(userId: number, gameId: number, quantity: number): Promise<CartSummary> {
        if (!Number.isFinite(quantity) || quantity <= 0) {
            throw new CartError(400, "Invalid quantity.");
        }

        if (quantity > CartService.MaxDigitalQuantityPerGame) {
            throw new CartError(409, "Digital products can only be added once.");
        }

        const game: Game | null = await this._gameService.getGameById(gameId);

        if (!game) {
            throw new CartError(404, "Game not found.");
        }

        const userCart: CartItem[] = this.getOrCreateUserCart(userId);
        const existingItem: CartItem | undefined = userCart.find((item: CartItem) => item.gameId === gameId);

        if (existingItem) {
            throw new CartError(409, "Digital products can only be added once.");
        }

        if (CartService.MaxDigitalQuantityPerGame > game.stock) {
            throw new CartError(409, "Requested quantity exceeds available stock.");
        }

        userCart.push({
            gameId: game.gameId,
            title: game.title,
            description: game.description,
            price: game.price,
            image: game.image,
            quantity: CartService.MaxDigitalQuantityPerGame,
        });

        return this.createSummary(userCart);
    }

    public getCart(userId: number): CartSummary {
        const userCart: CartItem[] = this.getOrCreateUserCart(userId);

        return this.createSummary(userCart);
    }

    public removeItem(userId: number, gameId: number): CartSummary {
        const userCart: CartItem[] = this.getOrCreateUserCart(userId);
        const itemIndex: number = userCart.findIndex((item: CartItem) => item.gameId === gameId);

        if (itemIndex < 0) {
            throw new CartError(404, "Item not found in cart.");
        }

        userCart.splice(itemIndex, 1);

        return this.createSummary(userCart);
    }

    private getOrCreateUserCart(userId: number): CartItem[] {
        const existingCart: CartItem[] | undefined = this._cartsByUserId.get(userId);

        if (existingCart) {
            return existingCart;
        }

        const newCart: CartItem[] = [];
        this._cartsByUserId.set(userId, newCart);

        return newCart;
    }

    private createSummary(items: CartItem[]): CartSummary {
        const itemClones: CartItem[] = items.map((item: CartItem) => ({
            ...item,
        }));
        const totalItems: number = itemClones.reduce((total: number, item: CartItem) => total + item.quantity, 0);
        const totalPrice: number = itemClones.reduce(
            (total: number, item: CartItem) => total + (item.price * item.quantity),
            0
        );

        return {
            items: itemClones,
            totalItems,
            totalPrice,
        };
    }
}
