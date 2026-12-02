import { ProductReviewService } from "@api/services/ProductReviewService";
import { CreateProductReviewRequest, CreateProductReviewResponse, ProductReview } from "@shared/types";
import { Request, Response } from "express";

/**
 * Handles product review endpoints.
 */
export class ProductReviewController {
    private readonly _productReviewService: ProductReviewService = new ProductReviewService();

    public async getReviewsByGameId(req: Request, res: Response): Promise<void> {
        try {
            const rawGameId: string = Array.isArray(req.params.id) ? req.params.id[0] ?? "" : req.params.id;
            const gameId: number = Number.parseInt(rawGameId, 10);

            if (!Number.isFinite(gameId)) {
                res.status(400).json({ message: "Invalid game ID." });

                return;
            }

            const reviews: ProductReview[] = await this._productReviewService.getReviewsByGameId(gameId);
            res.status(200).json(reviews);
        }
        catch {
            res.status(500).json({ message: "Unable to load reviews." });
        }
    }

    public async createReview(req: Request, res: Response): Promise<void> {
        const body: CreateProductReviewRequest = req.body as CreateProductReviewRequest;
        const gameId: number = Number.parseInt(String(body.gameId), 10);
        const rating: number = Number.parseInt(String(body.rating), 10);
        const description: string | null = this.normalizeDescription(body.description);

        if (!req.userId) {
            res.status(401).json({ message: "Je moet ingelogd zijn om een review te plaatsen." });

            return;
        }

        if (!Number.isInteger(gameId) || gameId <= 0) {
            res.status(400).json({ message: "Invalid game ID." });

            return;
        }

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            res.status(400).json({ message: "Rating must be between 1 and 5." });

            return;
        }

        try {
            const hasPurchasedGame: boolean = await this._productReviewService.hasCustomerPurchasedGame(req.userId, gameId);

            if (!hasPurchasedGame) {
                res.status(403).json({ message: "Je kunt alleen een review plaatsen voor een game die je hebt gekocht." });

                return;
            }

            const hasReviewedGame: boolean = await this._productReviewService.hasCustomerReviewedGame(req.userId, gameId);

            if (hasReviewedGame) {
                res.status(409).json({ message: "Je hebt deze game al gereviewd." });

                return;
            }

            const review: ProductReview = await this._productReviewService.createReview(
                req.userId,
                gameId,
                rating,
                description
            );
            const response: CreateProductReviewResponse = { review };

            res.status(201).json(response);
        }
        catch {
            res.status(500).json({ message: "Unable to create review." });
        }
    }

    private normalizeDescription(value: string | undefined): string | null {
        if (typeof value !== "string") {
            return null;
        }

        const trimmedValue: string = value.trim();

        return trimmedValue.length > 0 ? trimmedValue : null;
    }
}
