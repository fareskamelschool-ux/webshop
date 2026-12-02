import { CustomerOrderDetail, CustomerOrderSummary, CustomerProfile } from "@shared/types";
import { AuthService } from "@web/services/AuthService";

type ErrorResponse = {
    message?: string;
};

/**
 * Error that indicates the authenticated session is no longer valid.
 */
export class AccountUnauthorizedError extends Error {
    /**
     * Creates a standardized unauthorized error message for account requests.
     *
     * @returns Does not return a value.
     */
    public constructor() {
        super("Je sessie is verlopen. Log opnieuw in.");
        this.name = "AccountUnauthorizedError";
    }
}

/**
 * Service for loading account profile and order history for authenticated customers.
 */
export class AccountService {
    private readonly _authService: AuthService = new AuthService();

    /**
     * Loads the authenticated customer's profile.
     *
     * @returns The authenticated customer profile.
     */
    public async getProfile(): Promise<CustomerProfile> {
        const response: Response = await fetch(this.getApiUrl("account/profile"), {
            method: "GET",
            credentials: "include",
            headers: this.getAuthHeaders(),
        });

        if (!response.ok) {
            if (response.status === 401) {
                throw new AccountUnauthorizedError();
            }

            throw new Error(await this.getErrorMessage(response, "Profiel laden mislukt. Probeer het later opnieuw."));
        }

        return await response.json() as CustomerProfile;
    }

    /**
     * Loads historical orders for the authenticated customer.
     *
     * @returns Historical orders sorted by the backend response.
     */
    public async getOrders(): Promise<CustomerOrderSummary[]> {
        const response: Response = await fetch(this.getApiUrl("account/orders"), {
            method: "GET",
            credentials: "include",
            headers: this.getAuthHeaders(),
        });

        if (!response.ok) {
            if (response.status === 401) {
                throw new AccountUnauthorizedError();
            }

            throw new Error(
                await this.getErrorMessage(response, "Besteloverzicht laden mislukt. Probeer het later opnieuw.")
            );
        }

        return await response.json() as CustomerOrderSummary[];
    }

    /**
     * Loads one historical order including order lines.
     *
     * @param orderId - Unique identifier of the order to load.
     * @returns The detailed order including all order lines.
     */
    public async getOrderDetails(orderId: number): Promise<CustomerOrderDetail> {
        if (!Number.isFinite(orderId) || orderId <= 0) {
            throw new Error("Ongeldig bestelnummer.");
        }

        const response: Response = await fetch(this.getApiUrl(`account/orders/${Math.floor(orderId)}`), {
            method: "GET",
            credentials: "include",
            headers: this.getAuthHeaders(),
        });

        if (!response.ok) {
            if (response.status === 401) {
                throw new AccountUnauthorizedError();
            }

            throw new Error(await this.getErrorMessage(response, "Bestelling laden mislukt. Probeer het later opnieuw."));
        }

        return await response.json() as CustomerOrderDetail;
    }

    /**
     * Builds an absolute API URL from a relative account endpoint path.
     *
     * @param path - Relative endpoint path without a leading slash requirement.
     * @returns Absolute API URL for the given path.
     */
    private getApiUrl(path: string): string {
        const baseUrl: string = VITE_API_URL.endsWith("/") ? VITE_API_URL : `${VITE_API_URL}/`;

        return `${baseUrl}${path}`;
    }

    /**
     * Returns authenticated request headers from the auth service.
     *
     * @returns HTTP headers required for authenticated API calls.
     */
    private getAuthHeaders(): Record<string, string> {
        return this._authService.getAuthHeaders();
    }

    /**
     * Extracts a readable error message from an API response body.
     *
     * @param response - API response object that may contain an error payload.
     * @param fallbackMessage - Message used when no valid payload message is available.
     * @returns The resolved error message to show to the user.
     */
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
