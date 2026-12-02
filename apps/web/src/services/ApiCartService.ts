import { AuthService } from "@web/services/AuthService";

export type ApiCartItem = {
    gameId: number;
    title: string;
    description: string;
    price: number;
    image: string | null;
    quantity: number;
};

export type ApiCartSummary = {
    items: ApiCartItem[];
    totalItems: number;
    totalPrice: number;
};

type ErrorResponse = {
    message?: string;
};

export class ApiCartError extends Error {
    public readonly statusCode: number;

    public constructor(statusCode: number, message: string) {
        super(message);
        this.name = "ApiCartError";
        this.statusCode = statusCode;
    }
}

/**
 * Synchronizes cart changes with the authenticated API cart.
 */
export class ApiCartService {
    private readonly _authService: AuthService = new AuthService();

    public isAuthenticated(): boolean {
        return this._authService.isAuthenticated();
    }

    public async getCart(): Promise<ApiCartSummary> {
        const response: Response = await fetch(this.getApiUrl("cart"), {
            method: "GET",
            credentials: "include",
            headers: this.getAuthHeaders(),
        });

        if (!response.ok) {
            throw await this.toApiCartError(response, "Winkelwagen laden mislukt.");
        }

        return await response.json() as ApiCartSummary;
    }

    public async addItem(gameId: number): Promise<ApiCartSummary> {
        const response: Response = await fetch(this.getApiUrl("cart/add"), {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                ...this.getAuthHeaders(),
            },
            body: JSON.stringify({
                gameId: Math.floor(gameId),
                quantity: 1,
            }),
        });

        if (!response.ok) {
            throw await this.toApiCartError(response, "Toevoegen aan winkelwagen mislukt.");
        }

        return await response.json() as ApiCartSummary;
    }

    public async removeItem(gameId: number): Promise<ApiCartSummary> {
        const response: Response = await fetch(this.getApiUrl(`cart/${Math.floor(gameId)}`), {
            method: "DELETE",
            credentials: "include",
            headers: this.getAuthHeaders(),
        });

        if (!response.ok) {
            throw await this.toApiCartError(response, "Verwijderen uit winkelwagen mislukt.");
        }

        return await response.json() as ApiCartSummary;
    }

    private getApiUrl(path: string): string {
        const baseUrl: string = VITE_API_URL.endsWith("/") ? VITE_API_URL : `${VITE_API_URL}/`;

        return `${baseUrl}${path}`;
    }

    private getAuthHeaders(): Record<string, string> {
        return this._authService.getAuthHeaders();
    }

    private async toApiCartError(response: Response, fallbackMessage: string): Promise<ApiCartError> {
        const message: string = await this.getErrorMessage(response, fallbackMessage);

        return new ApiCartError(response.status, message);
    }

    private async getErrorMessage(response: Response, fallbackMessage: string): Promise<string> {
        try {
            const responseBody: ErrorResponse = await response.json() as ErrorResponse;

            if (responseBody.message) {
                return responseBody.message;
            }
        }
        catch {
            // Ignore invalid error payloads and return fallback message.
        }

        return fallbackMessage;
    }
}
