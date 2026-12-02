import { Request, Response } from "express";
import { Game, GameService } from "@api/services/GameService";
import { GameImportService } from "@api/services/GameImportService";
import { IPriceService, ProductPrice } from "@api/interfaces/IPriceService";
import { PriceService } from "@api/services/PriceService";

/**
 * Handles public game endpoints for the webshop.
 */
export class GameController {
    private readonly _gameService: GameService = new GameService();
    private readonly _gameImportService: GameImportService = new GameImportService();
    private readonly _priceService: IPriceService = new PriceService();

    private hasDatabasePrice(game: Game): boolean {
        return Number.isFinite(game.price) && game.price > 0;
    }

    private createDatabasePrice(game: Game): ProductPrice {
        return {
            amount: game.price,
            currency: "EURO",
            validUntil: null,
            isFallback: false,
        };
    }

    /**
     * Returns all games that can be shown in the webshop.
     */
    public async getGames(_req: Request, res: Response): Promise<void> {
        try {
            const games: Game[] = await this._gameService.getGames();
            res.status(200).json(games);
        }
        catch {
            res.status(500).json({ message: "Unable to load games." });
        }
    }

    /**
     * Returns one game by its route ID.
     */
    public async getGameById(req: Request, res: Response): Promise<void> {
        try {
            const rawGameId: string = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
            const gameId: number = Number.parseInt(rawGameId, 10);

            if (!Number.isFinite(gameId)) {
                res.status(400).json({ message: "Invalid game ID." });

                return;
            }

            const game: Game | null = await this._gameService.getGameById(gameId);

            if (!game) {
                res.status(404).json({ message: "Game not found." });

                return;
            }

            const price: ProductPrice = this.hasDatabasePrice(game)
                ? this.createDatabasePrice(game)
                : await this._priceService.getPriceForProduct(game.gameId, game.price);

            res.status(200).json({
                ...game,
                price: price.amount,
                priceCurrency: price.currency,
                priceValidUntil: price.validUntil,
                hasFallbackPrice: price.isFallback,
            });
        }
        catch {
            res.status(500).json({ message: "Unable to load game." });
        }
    }

    /**
     * Imports games into the local webshop database.
     */
    public async importGames(_req: Request, res: Response): Promise<void> {
        try {
            const importedCount: number = await this._gameImportService.importGames();
            res.status(200).json({ message: "Games imported successfully.", importedCount });
        }
        catch (error: unknown) {
            console.error(error);
            res.status(500).json({
                message: "Unable to import games.",
                error: error instanceof Error ? error.message : "Unknown error",
            });
        }
    }

    /**
     * Returns games related to a given game based on shared category.
     */
    public async getRelatedProducts(req: Request, res: Response): Promise<void> {
        try {
            const rawGameId: string = Array.isArray(req.params.id)
                ? req.params.id[0]
                : req.params.id;
            const gameId: number = Number.parseInt(rawGameId, 10);

            if (!Number.isFinite(gameId)) {
                res.status(400).json({ message: "Invalid game ID." });

                return;
            }

            const related: Game[] = await this._gameService.getRelatedProducts(gameId);
            res.status(200).json(related);
        }
        catch {
            res.status(500).json({ message: "Unable to load related products." });
        }
    }
}
