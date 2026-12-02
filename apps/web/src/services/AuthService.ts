import { AuthenticatedCustomer, LoginRequest, LoginResponse } from "@shared/types";

type StoredAuthSession = LoginResponse;

type ErrorResponse = {
    message?: string;
};

/**
 * Service for logging customers in and keeping the frontend auth state in sync.
 */
export class AuthService {
    private readonly _storageKey: string = "questoria-auth";
    public static readonly authUpdatedEventName: string = "webshop:auth-updated";

    public async login(email: string, password: string): Promise<LoginResponse> {
        const payload: LoginRequest = {
            email: email.trim(),
            password: password.trim(),
        };

        const response: Response = await fetch(this.getApiUrl("auth/login"), {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(await this.getErrorMessage(response));
        }

        const loginResponse: LoginResponse = await response.json() as LoginResponse;
        this.storeSession(loginResponse);

        return loginResponse;
    }

    public async logout(): Promise<void> {
        const sessionId: string | null = this.getSessionId();

        try {
            if (sessionId) {
                await fetch(this.getApiUrl("session"), {
                    method: "DELETE",
                    credentials: "include",
                    headers: this.getAuthHeaders(),
                });
            }
        }
        catch {
            // Ignore API failures and always clear the local auth state.
        }
        finally {
            window.localStorage.removeItem(this._storageKey);
            this.dispatchAuthUpdatedEvent();
        }
    }

    public getSessionId(): string | null {
        return this.getStoredSession()?.sessionId ?? null;
    }

    public getCurrentCustomer(): AuthenticatedCustomer | null {
        return this.getStoredSession()?.customer ?? null;
    }

    public isAuthenticated(): boolean {
        return this.getSessionId() !== null;
    }

    public getAuthHeaders(): Record<string, string> {
        const sessionId: string | null = this.getSessionId();

        return sessionId ? { "x-session": sessionId } : {};
    }

    private storeSession(session: StoredAuthSession): void {
        window.localStorage.setItem(this._storageKey, JSON.stringify(session));
        this.dispatchAuthUpdatedEvent();
    }

    private getStoredSession(): StoredAuthSession | null {
        const rawSession: string | null = window.localStorage.getItem(this._storageKey);

        if (!rawSession) {
            return null;
        }

        try {
            const parsedSession: unknown = JSON.parse(rawSession);

            if (!parsedSession || typeof parsedSession !== "object") {
                return null;
            }

            const candidate: Partial<StoredAuthSession> = parsedSession;

            if (
                typeof candidate.sessionId !== "string" ||
                !candidate.customer ||
                typeof candidate.customer.customerId !== "number" ||
                typeof candidate.customer.email !== "string" ||
                typeof candidate.customer.name !== "string"
            ) {
                return null;
            }

            return candidate as StoredAuthSession;
        }
        catch {
            return null;
        }
    }

    private async getErrorMessage(response: Response): Promise<string> {
        try {
            const errorResponse: ErrorResponse = await response.json() as ErrorResponse;

            if (errorResponse.message) {
                return errorResponse.message;
            }
        }
        catch {
            // Ignore malformed error bodies and fall back to a generic message.
        }

        return "Inloggen mislukt. Probeer het later opnieuw.";
    }

    private getApiUrl(path: string): string {
        const baseUrl: string = VITE_API_URL.endsWith("/") ? VITE_API_URL : `${VITE_API_URL}/`;

        return `${baseUrl}${path}`;
    }

    private dispatchAuthUpdatedEvent(): void {
        window.dispatchEvent(new CustomEvent(AuthService.authUpdatedEventName));
    }
}
