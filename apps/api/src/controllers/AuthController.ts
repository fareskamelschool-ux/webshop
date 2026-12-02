import { Request, Response } from "express";
import { LoginRequest, LoginResponse } from "@shared/types";
import { AuthError, AuthService } from "@api/services/AuthService";

export class AuthController {
    private readonly _authService: AuthService = new AuthService();
    private static readonly SessionCookieMaxAgeInMilliseconds: number = 60 * 60_000;

    public async login(req: Request, res: Response): Promise<void> {
        const body: LoginRequest = req.body as LoginRequest;

        try {
            const response: LoginResponse = await this._authService.login(body.email, body.password);
            res.cookie("session", response.sessionId, {
                httpOnly: true,
                maxAge: AuthController.SessionCookieMaxAgeInMilliseconds,
                sameSite: "lax",
                secure: process.env.NODE_ENV === "production",
            });

            res.status(200).json(response);
        }
        catch (error: unknown) {
            if (error instanceof AuthError) {
                res.status(error.statusCode).json({ message: error.message });

                return;
            }

            res.status(500).json({ message: "Inloggen mislukt. Probeer het later opnieuw." });
        }
    }
}
