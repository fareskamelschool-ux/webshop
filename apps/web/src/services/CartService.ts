import { Game } from "@shared/types";

export type CartItem = {
    gameId: number;
    title: string;
    description: string;
    price: number;
    image: string | null;
    quantity: number;
};

/**
 * Stores cart items in local storage for the webshop frontend.
 */
export class CartService {
    private readonly _storageKey: string = "questoria-cart";
    public static readonly cartUpdatedEventName: string = "webshop:cart-updated";

    public getItems(): CartItem[] {
        const storedCart: string | null = window.localStorage.getItem(this._storageKey);

        if (!storedCart) {
            return [];
        }

        try {
            const parsedCart: unknown = JSON.parse(storedCart);

            if (!Array.isArray(parsedCart)) {
                return [];
            }

            return this.sanitizeItems(parsedCart as CartItem[]);
        }
        catch {
            return [];
        }
    }

    public hasItem(gameId: number): boolean {
        return this.getItems().some((item: CartItem) => item.gameId === gameId);
    }

    public addItem(game: Game): CartItem[] {
        const items: CartItem[] = this.getItems();
        const existingItem: CartItem | undefined = items.find((item: CartItem) => item.gameId === game.gameId);

        if (existingItem) {
            return items;
        }

        items.push({
            gameId: game.gameId,
            title: game.title,
            description: game.description,
            price: game.price,
            image: game.image,
            quantity: 1,
        });

        this.saveItems(items);

        return items;
    }

    public updateItemQuantity(gameId: number, quantity: number): CartItem[] {
        const items: CartItem[] = this.getItems();
        const existingItem: CartItem | undefined = items.find((item: CartItem) => item.gameId === gameId);

        if (!existingItem) {
            return items;
        }

        existingItem.quantity = this.normalizeQuantity(quantity);
        this.saveItems(items);

        return items;
    }

    public removeItem(gameId: number): CartItem[] {
        const items: CartItem[] = this.getItems();
        const filteredItems: CartItem[] = items.filter((item: CartItem) => item.gameId !== gameId);

        if (filteredItems.length === items.length) {
            return items;
        }

        this.saveItems(filteredItems);

        return filteredItems;
    }

    public getTotalItems(): number {
        return this.getItems().reduce((total: number, item: CartItem) => total + item.quantity, 0);
    }

    public getTotalPrice(): number {
        return this.getItems().reduce((total: number, item: CartItem) => total + (item.price * item.quantity), 0);
    }

    public clearItems(): void {
        this.saveItems([]);
    }

    private normalizeQuantity(quantity: number): number {
        if (!Number.isFinite(quantity) || quantity < 1) {
            return 1;
        }

        return 1;
    }

    private sanitizeItems(items: CartItem[]): CartItem[] {
        const uniqueItemsByGameId: Map<number, CartItem> = new Map<number, CartItem>();

        for (const item of items) {
            if (uniqueItemsByGameId.has(item.gameId)) {
                continue;
            }

            uniqueItemsByGameId.set(item.gameId, {
                ...item,
                quantity: 1,
            });
        }

        return Array.from(uniqueItemsByGameId.values());
    }

    private saveItems(items: CartItem[]): void {
        window.localStorage.setItem(this._storageKey, JSON.stringify(items));

        const totalItems: number = items.reduce((total: number, item: CartItem) => total + item.quantity, 0);
        window.dispatchEvent(
            new CustomEvent<{ totalItems: number }>(CartService.cartUpdatedEventName, {
                detail: {
                    totalItems,
                },
            })
        );
    }
}
