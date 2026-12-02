import { html } from "@web/helpers/webComponents";
import { winkelwagenStyles } from "@web/components/winkelwagenStyles";

/**
 * Renders the cart page layout.
 */
export class CartComponent extends HTMLElement {
    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });
        this.render();
    }

    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const style: HTMLStyleElement = document.createElement("style");
        style.textContent = winkelwagenStyles;

        const element: HTMLElement = html`
            <main class="winkelwagen-container">
                <section class="producten-sectie">
                    <h1>Winkelwagen</h1>
                    <div class="product-lijst"></div>
                    <p class="winkelwagen-leeg">Je winkelwagen is nog leeg.</p>
                </section>

                <aside class="overzicht-sectie">
                    <h2>Overzicht</h2>
                    <div class="overzicht-rij">
                        <span>Totaal artikelen</span>
                        <span class="overzicht-aantal">0</span>
                    </div>

                    <div class="kortingscode-sectie">
                        <label class="kortingscode-label" for="kortingscode-input">Kortingscode</label>
                        <div class="kortingscode-form">
                            <input
                                class="kortingscode-input"
                                id="kortingscode-input"
                                type="text"
                                placeholder="Bijv. WELKOM10"
                                autocomplete="off"
                            />
                            <button class="kortingscode-knop" type="button">Toepassen</button>
                        </div>
                        <p class="kortingscode-feedback" aria-live="polite"></p>
                        <p class="kortingscode-status">
                            Actieve code: <span class="overzicht-korting-code">geen</span>
                        </p>
                    </div>

                    <div class="overzicht-rij overzicht-korting-rij">
                        <span>Korting</span>
                        <span class="overzicht-korting-bedrag">- EUR 0.00</span>
                    </div>

                    <div class="overzicht-totaal">
                        <span>Nog te betalen</span>
                        <span class="overzicht-bedrag">EUR 0.00</span>
                    </div>

                    <div class="loyalty-preview" aria-live="polite">
                        <span>Te verdienen punten</span>
                        <strong class="overzicht-punten">0 punten</strong>
                    </div>
                    <a class="bestel-knop" href="betaling.html">Verder naar bestellen</a>
                </aside>
            </main>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
    }
}

if (!window.customElements.get("webshop-cart")) {
    window.customElements.define("webshop-cart", CartComponent);
}
