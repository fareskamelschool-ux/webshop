import { html } from "@web/helpers/webComponents";

/**
 * Renders the shared footer for all webshop pages.
 */
export class FooterComponent extends HTMLElement {
    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });
        this.render();
    }

    /**
     * Renders the component content.
     */
    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const style: HTMLStyleElement = document.createElement("style");
        style.textContent = `
            @import url("https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap");

            :host {
                display: block;
                width: 100%;
                font-family: "Poppins", sans-serif;
            }

            .footer {
                background-color: #31493c;
                color: #ffffff;
                border-top: 1px solid #2d2d2d;
                padding: 2rem 1.5rem 1.25rem;
            }

            .footer-content {
                width: 100%;
                max-width: 1200px;
                margin: 0 auto;
                display: grid;
                grid-template-columns: 1.2fr 1fr 1fr;
                gap: 1.5rem;
                align-items: start;
            }

            .brand-block {
                display: flex;
                flex-direction: column;
                gap: 0.85rem;
            }

            .brand-link {
                display: inline-flex;
                align-items: center;
                text-decoration: none;
                width: fit-content;
            }

            .brand-link img {
                width: 160px;
                height: auto;
                display: block;
                object-fit: contain;
            }

            .brand-copy,
            .contact-list,
            .nav-list {
                margin: 0;
                padding: 0;
                list-style: none;
            }

            .brand-copy {
                color: #d7e1db;
                line-height: 1.7;
                max-width: 34ch;
            }

            .column-title {
                margin: 0 0 0.85rem;
                font-size: 1rem;
                font-weight: 700;
                color: #ffffff;
            }

            .contact-list,
            .nav-list {
                display: flex;
                flex-direction: column;
                gap: 0.7rem;
            }

            .contact-list a,
            .nav-list a {
                color: #d7e1db;
                text-decoration: none;
                transition: color 0.2s ease;
            }

            .contact-list a:hover,
            .nav-list a:hover {
                color: #ffffff;
            }

            .footer-bottom {
                width: 100%;
                max-width: 1200px;
                margin: 1.5rem auto 0;
                padding-top: 1rem;
                border-top: 1px solid rgba(255, 255, 255, 0.14);
                color: #d7e1db;
                font-size: 0.88rem;
                letter-spacing: 0.02em;
            }

            .footer-bottom p {
                margin: 0;
            }

            @media (max-width: 900px) {
                .footer-content {
                    grid-template-columns: 1fr 1fr;
                }

                .brand-block {
                    grid-column: 1 / -1;
                }
            }

            @media (max-width: 600px) {
                .footer {
                    padding: 1.5rem 1rem 1.1rem;
                }

                .footer-content {
                    grid-template-columns: 1fr;
                    gap: 1.25rem;
                }

                .brand-link img {
                    width: 140px;
                }
            }
        `;

        const element: HTMLElement = html`
            <footer class="footer">
                <div class="footer-content">
                    <section class="brand-block" aria-label="Questoria bedrijfsinformatie">
                        <a class="brand-link" href="/index.html">
                            <img src="assets/images/questoria-logo.png" alt="Questoria logo" />
                        </a>
                        <p class="brand-copy">
                            Questoria helpt je snel naar je volgende game met duidelijke productinformatie,
                            directe support en een overzichtelijke webshopervaring.
                        </p>
                    </section>

                    <section aria-label="Contactgegevens">
                        <h2 class="column-title">Contact</h2>
                        <ul class="contact-list">
                            <li><a href="mailto:support@questoria.nl">support@questoria.nl</a></li>
                            <li><a href="tel:+31201234567">+31 20 123 4567</a></li>
                            <li><a href="tel:+31201234567">KVK: 126474836</a></li>
                        </ul>
                    </section>

                    <nav aria-label="Footer navigatie">
                        <h2 class="column-title">Navigatie</h2>
                        <ul class="nav-list">
                            <li><a href="/index.html">Home</a></li>
                            <li><a href="/products.html">Shop</a></li>
                            <li><a href="/index.html#contact">Contact</a></li>
                        </ul>
                    </nav>
                </div>

                <div class="footer-bottom">
                    <p>&copy; 2026 Questoria Webshop. Alle rechten voorbehouden.</p>
                </div>
            </footer>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
    }
}

window.customElements.define("webshop-footer", FooterComponent);
