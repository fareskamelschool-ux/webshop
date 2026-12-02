import { CreateProductReviewRequest, CreateProductReviewResponse, ProductReview } from "@shared/types";
import { AuthService } from "@web/services/AuthService";

type ErrorResponse = {
    message?: string;
};

/**
 * Service for fetching product reviews from the webshop API.
 */
export class ReviewService {
    private readonly _authService: AuthService = new AuthService();

    private isDebugEnabled(): boolean {
        return typeof window !== "undefined" && window.localStorage.getItem("debugReviews") === "1";
    }

    private getApiUrl(path: string): string {
        const baseUrl: string = VITE_API_URL.endsWith("/") ? VITE_API_URL : `${VITE_API_URL}/`;

        return `${baseUrl}${path}`;
    }

    /**
     * Fetches all reviews for one product.
     */
    public async getReviewsByGameId(gameId: number): Promise<ProductReview[]> {
        const url: string = this.getApiUrl(`products/${gameId}/reviews`);

        if (this.isDebugEnabled()) {
            console.groupCollapsed(`[ReviewService] GET ${url}`);
            console.log("request", { gameId, url });
        }

        const response: Response = await fetch(url);

        if (!response.ok) {
            if (this.isDebugEnabled()) {
                console.log("response", { status: response.status, ok: response.ok });
                console.groupEnd();
            }

            throw new Error("Unable to fetch reviews.");
        }

        const bodyText: string = await response.text();
        const payload: unknown = bodyText.length > 0 ? (JSON.parse(bodyText) as unknown) : null;
        const payloadArray: unknown[] | null = Array.isArray(payload) ? (payload as unknown[]) : null;
        const reviews: ProductReview[] = (payloadArray ?? []) as ProductReview[];

        if (this.isDebugEnabled()) {
            console.log("response", { status: response.status, ok: response.ok });
            console.log("payload", {
                type: Array.isArray(payload) ? "array" : typeof payload,
                length: payloadArray ? payloadArray.length : null,
                firstItem: payloadArray ? payloadArray[0] : null,
            });
            console.groupEnd();
        }

        return reviews;
    }

    public async createReview(gameId: number, rating: number, description: string): Promise<ProductReview> {
        const requestBody: CreateProductReviewRequest = {
            gameId,
            rating,
            description,
        };
        const response: Response = await fetch(this.getApiUrl("products/reviews"), {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                ...this._authService.getAuthHeaders(),
            },
            body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
            if (response.status === 401) {
                throw new Error("Je sessie is verlopen. Log opnieuw in om een review te plaatsen.");
            }

            throw new Error(await this.getErrorMessage(response));
        }

        const responseBody: CreateProductReviewResponse = await response.json() as CreateProductReviewResponse;

        return responseBody.review;
    }

    private async getErrorMessage(response: Response): Promise<string> {
        try {
            const responseBody: ErrorResponse = await response.json() as ErrorResponse;

            if (responseBody.message) {
                return responseBody.message;
            }
        }
        catch {
            // Ignore malformed error bodies and return fallback message.
        }

        return "Review plaatsen mislukt. Probeer het later opnieuw.";
    }
}
