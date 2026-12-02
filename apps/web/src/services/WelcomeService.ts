import { SecretResponse, SessionResponse, WelcomeResponse } from "@shared/types";
import { IWelcomeService } from "@web/interfaces/IWelcomeService";

/**
 * This controller demonstrates the use of sessions, cookies and Services.
 *
 * @remarks This class should be removed from the final product!
 */
export class WelcomeService implements IWelcomeService {
    public async getSession(): Promise<string> {
        const response: Response = await fetch(`${VITE_API_URL}session`, {
            credentials: "include",
        });

        const sessionData: unknown = await response.json();
        const sessionResponse: SessionResponse = sessionData as SessionResponse;

        return sessionResponse.sessionId;
    }

    public async deleteSession(): Promise<void> {
        await fetch(`${VITE_API_URL}session`, {
            method: "DELETE",
            credentials: "include",
        });
    }

    public async getWelcome(): Promise<string> {
        const response: Response = await fetch(`${VITE_API_URL}welcome`, {
            credentials: "include",
        });

        const welcomeData: unknown = await response.json();
        const welcomeResponse: WelcomeResponse = welcomeData as WelcomeResponse;

        return welcomeResponse.message;
    }

    public async getSecret(): Promise<string> {
        const response: Response = await fetch(`${VITE_API_URL}secret`, {
            credentials: "include",
        });

        const secretData: unknown = await response.json();
        const secretResponse: SecretResponse = secretData as SecretResponse;

        return `Je bent user ID ${secretResponse.userId} met sessie ID ${secretResponse.sessionId}!`;
    }
}
