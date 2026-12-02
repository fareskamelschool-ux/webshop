import { AuthenticatedCustomer, LoginResponse } from "@shared/types";
import { html } from "@web/helpers/webComponents";
import { AuthService } from "@web/services/AuthService";

type ValidationResult = {
    isValid: boolean;
    message: string;
};

/**
 * Login form for authenticating webshop customers.
 */
export class LoginWebComponent extends HTMLElement {
    private readonly _authService: AuthService = new AuthService();
    private _isSubmitting: boolean = false;
    private _feedbackMessage: string = "";
    private _feedbackType: "error" | "success" | "info" = "info";
    private _emailValue: string = "";
    private _passwordValue: string = "";

    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });
        this.render();
    }

    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const currentCustomer: AuthenticatedCustomer | null = this._authService.getCurrentCustomer();
        const style: HTMLStyleElement = document.createElement("style");

        style.textContent = `
            :host {
                display: block;
                width: 100%;
                font-family: "Poppins", sans-serif;
                color: #ffffff;
            }

            :host,
            *,
            *::before,
            *::after {
                box-sizing: border-box;
            }

            .login-shell {
                display: grid;
                grid-template-columns: 1fr;
                gap: clamp(1.25rem, 4vw, 2rem);
                padding: clamp(1.25rem, 4vw, 2rem);
                width: 100%;
                border: 1px solid #3f5d4d;
                border-radius: 14px;
                background: linear-gradient(180deg, #31493c, #24352b);
                box-shadow: 0 16px 36px rgba(0, 0, 0, 0.18);
            }

            .intro,
            .account-state,
            .account-card {
                min-width: 0;
            }

            .intro h1,
            .account-state h2 {
                margin: 0 0 0.75rem;
                font-size: clamp(1.6rem, 3.5vw, 2rem);
                line-height: 1.2;
            }

            .intro p,
            .account-state p {
                margin: 0;
                line-height: 1.7;
                color: #e7efe9;
                overflow-wrap: anywhere;
            }

            .eyebrow {
                display: inline-block;
                margin-bottom: 0.75rem;
                color: #d7e1db;
                letter-spacing: 0.08em;
                text-transform: uppercase;
                font-size: 0.82rem;
                font-weight: 600;
            }

            .login-form {
                display: grid;
                gap: 1rem;
            }

            .field-group {
                display: grid;
                gap: 0.45rem;
            }

            label {
                font-weight: 600;
            }

            input {
                width: 100%;
                box-sizing: border-box;
                border: 1px solid #5f7f6e;
                border-radius: 8px;
                padding: 0.9rem 1rem;
                background-color: #ffffff;
                color: #1f1f1f;
                font: inherit;
                font-size: 1rem;
                min-height: 44px;
            }

            input:focus {
                outline: 2px solid #f2d680;
                outline-offset: 2px;
            }

            .feedback {
                min-height: 1.5rem;
                margin: 0;
                padding: 0.85rem 1rem;
                border-radius: 8px;
                font-weight: 500;
                line-height: 1.5;
                overflow-wrap: anywhere;
            }

            .feedback.hidden {
                display: none;
            }

            .feedback.error {
                background-color: rgba(214, 64, 69, 0.18);
                border: 1px solid rgba(255, 180, 180, 0.42);
                color: #ffd9d9;
            }

            .feedback.success {
                background-color: rgba(91, 169, 124, 0.22);
                border: 1px solid rgba(183, 240, 202, 0.42);
                color: #ebfff1;
            }

            .feedback.info {
                background-color: rgba(242, 214, 128, 0.18);
                border: 1px solid rgba(242, 214, 128, 0.35);
                color: #fff0c2;
            }

            .actions {
                display: flex;
                flex-wrap: wrap;
                gap: 0.75rem;
                align-items: center;
            }

            .actions > * {
                flex: 1 1 12rem;
            }

            button,
            .text-link {
                border: 1px solid #ffffff;
                border-radius: 8px;
                padding: 0.85rem 1.1rem;
                font: inherit;
                font-weight: 600;
                min-height: 44px;
                cursor: pointer;
                transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
            }

            button {
                background-color: #ffffff;
                color: #1f1f1f;
                touch-action: manipulation;
            }

            button:hover:not(:disabled),
            .text-link:hover {
                background-color: #1f1f1f;
                color: #ffffff;
            }

            button:focus-visible,
            .text-link:focus-visible {
                outline: 2px solid #f2d680;
                outline-offset: 2px;
            }

            button:disabled {
                opacity: 0.7;
                cursor: wait;
            }

            .text-link {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                text-decoration: none;
                background-color: transparent;
                color: #ffffff;
                touch-action: manipulation;
            }

            .account-card {
                display: grid;
                gap: 1rem;
                padding: 1.25rem;
                border-radius: 10px;
                background-color: rgba(255, 255, 255, 0.08);
            }

            .account-meta {
                display: grid;
                gap: 0.35rem;
            }

            .account-meta span {
                overflow-wrap: anywhere;
            }

            .account-meta strong {
                color: #ffffff;
            }

            @media (min-width: 900px) {
                .login-shell {
                    grid-template-columns: minmax(0, 0.95fr) minmax(320px, 420px);
                    align-items: start;
                }
            }

            @media (max-width: 640px) {
                .actions {
                    flex-direction: column;
                    align-items: stretch;
                }

                .actions > * {
                    flex: none;
                }

                button,
                .text-link {
                    width: 100%;
                    justify-content: center;
                }
            }
        `;

        const element: HTMLElement = currentCustomer
            ? html`
                <section class="login-shell">
                    <div class="account-state">
                        <span class="eyebrow">Account</span>
                        <h2>Je bent al ingelogd</h2>
                        <p>Je sessie is actief. Vanaf hier kun je terug naar de homepage of opnieuw uitloggen.</p>
                    </div>

                    <div class="account-card">
                        <div class="account-meta">
                            <span><strong>Naam:</strong> ${currentCustomer.name}</span>
                            <span><strong>Email:</strong> ${currentCustomer.email}</span>
                        </div>

                        <div class="actions">
                            <a class="text-link" href="/index.html">Ga naar home</a>
                            <button id="logout-button" type="button">Uitloggen</button>
                        </div>
                    </div>
                </section>
            `
            : html`
                <section class="login-shell">
                    <div class="intro">
                        <span class="eyebrow">Veilig Inloggen</span>
                        <h1>Log in op je Questoria account</h1>
                        <p>
                            Gebruik je emailadres en wachtwoord om toegang te krijgen tot je account en
                            opgeslagen gegevens.
                        </p>
                    </div>

                    <form class="login-form" novalidate>
                        <div class="field-group">
                            <label for="email">Emailadres</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autocomplete="email"
                                inputmode="email"
                                placeholder="naam@example.com"
                                value="${this._emailValue}"
                                required
                            />
                        </div>

                        <div class="field-group">
                            <label for="password">Wachtwoord</label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autocomplete="current-password"
                                placeholder="Voer je wachtwoord in"
                                value="${this._passwordValue}"
                                required
                                minlength="8"
                            />
                        </div>

                        <p class="feedback ${this._feedbackMessage ? this._feedbackType : "hidden"}">
                            ${this._feedbackMessage}
                        </p>

                        <div class="actions">
                            <button id="submit-button" type="submit">
                                ${this._isSubmitting ? "Bezig met inloggen..." : "Inloggen"}
                            </button>
                            <a class="text-link" href="/accountmaken.html">Account aanmaken</a>
                        </div>
                    </form>
                </section>
            `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);

        const formElement: HTMLFormElement | null = this.shadowRoot.querySelector(".login-form");
        const logoutButton: HTMLButtonElement | null = this.shadowRoot.querySelector("#logout-button");

        formElement?.addEventListener("submit", (event: SubmitEvent) => {
            void this.handleSubmit(event);
        });

        logoutButton?.addEventListener("click", () => {
            void this.handleLogout();
        });
    }

    private async handleSubmit(event: SubmitEvent): Promise<void> {
        event.preventDefault();

        if (!this.shadowRoot || this._isSubmitting) {
            return;
        }

        const emailInput: HTMLInputElement | null = this.shadowRoot.querySelector("#email");
        const passwordInput: HTMLInputElement | null = this.shadowRoot.querySelector("#password");

        if (!emailInput || !passwordInput) {
            return;
        }

        this._emailValue = emailInput.value;
        this._passwordValue = passwordInput.value;

        const validationResult: ValidationResult = this.validate(emailInput.value, passwordInput.value);

        if (!validationResult.isValid) {
            this.setFeedback(validationResult.message, "error");
            this.render();

            return;
        }

        this._isSubmitting = true;
        this.setFeedback("", "info");
        this.render();

        try {
            const response: LoginResponse = await this._authService.login(emailInput.value, passwordInput.value);
            this._isSubmitting = false;
            this._passwordValue = "";
            this.setFeedback(`Welkom terug, ${response.customer.name}. Je wordt doorgestuurd...`, "success");
            this.render();

            const destinationUrl: string = this.getPostLoginDestination();
            window.setTimeout(() => {
                window.location.href = destinationUrl;
            }, 600);
        }
        catch (error: unknown) {
            this._isSubmitting = false;
            this.setFeedback(
                error instanceof Error ? error.message : "Inloggen mislukt. Probeer het later opnieuw.",
                "error"
            );
            this.render();
        }
    }

    private validate(email: string, password: string): ValidationResult {
        const normalizedEmail: string = email.trim();
        const normalizedPassword: string = password.trim();

        if (!normalizedEmail || !normalizedPassword) {
            return {
                isValid: false,
                message: "Vul zowel je emailadres als wachtwoord in.",
            };
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return {
                isValid: false,
                message: "Vul een geldig emailadres in.",
            };
        }

        if (normalizedPassword.length < 8) {
            return {
                isValid: false,
                message: "Je wachtwoord moet minimaal 8 tekens bevatten.",
            };
        }

        return {
            isValid: true,
            message: "",
        };
    }

    private setFeedback(message: string, type: "error" | "success" | "info"): void {
        this._feedbackMessage = message;
        this._feedbackType = type;
    }

    private async handleLogout(): Promise<void> {
        await this._authService.logout();
        this.setFeedback("Je bent uitgelogd.", "info");
        this.render();
    }

    private getPostLoginDestination(): string {
        const redirectTarget: string | null = new URLSearchParams(window.location.search).get("redirect");

        if (!redirectTarget) {
            return "/index.html";
        }

        const normalizedTarget: string = redirectTarget.trim();

        if (!normalizedTarget.startsWith("/") || normalizedTarget.startsWith("//")) {
            return "/index.html";
        }

        return normalizedTarget;
    }
}

window.customElements.define("webshop-login", LoginWebComponent);
