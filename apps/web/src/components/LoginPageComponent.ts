import "@web/components/FooterComponent";
import "@web/components/LoginWebComponent";
import "@web/components/NavigationComponent";
import { html } from "@web/helpers/webComponents";

/**
 * Page layout wrapper for the login experience.
 */
export class LoginPageComponent extends HTMLElement {
    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });
        this.render();
    }

    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const style: HTMLStyleElement = document.createElement("style");
        style.textContent = `
            @import url("https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap");

            :host {
                display: block;
                min-height: 100vh;
                min-height: 100dvh;
                font-family: "Poppins", sans-serif;
                background-color: #ffffff;
                color: #1f1f1f;
            }

            .page {
                min-height: 100vh;
                min-height: 100dvh;
                display: flex;
                flex-direction: column;
            }

            .page-header {
                background-color: #31493c;
                border-bottom: 1px solid #2d2d2d;
                padding: 0.75rem 3rem;
            }

            .page-content {
                width: 100%;
                max-width: 1200px;
                margin: 0 auto;
                padding: 2rem 1.5rem calc(3rem + env(safe-area-inset-bottom));
                box-sizing: border-box;
                flex: 1;
            }

            @media (max-width: 768px) {
                .page-header {
                    padding: 0.75rem 1rem;
                }

                .page-content {
                    padding: 1.25rem 1rem calc(2rem + env(safe-area-inset-bottom));
                }
            }
        `;

        const element: HTMLElement = html`
            <div class="page">
                <header class="page-header">
                    <webshop-navigation></webshop-navigation>
                </header>

                <main class="page-content">
                    <webshop-login></webshop-login>
                </main>

                <webshop-footer></webshop-footer>
            </div>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
    }
}

window.customElements.define("webshop-page-login-shell", LoginPageComponent);
