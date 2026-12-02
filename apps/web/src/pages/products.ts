import "@web/components/ProductsPageComponent";
import { html } from "@web/helpers/webComponents";

/**
 * Renders the products page entry component.
 */
export class ProductsPageEntryComponent extends HTMLElement {
    public connectedCallback(): void {
        // Maakt een eigen afgeschermd DOM-gedeelte voor deze pagina.
        this.attachShadow({ mode: "open" });

        // Rendert de pagina-inhoud zodra het element op de pagina staat.
        this.render();
    }

    /**
     * Renders the component content.
     */
    private render(): void {
        if (!this.shadowRoot) {
            // Stopt veilig als Shadow DOM niet beschikbaar is.
            return;
        }

        // Plaatst de hoofdcomponent van de productenpagina.
        const element: HTMLElement = html`
            <webshop-products-page></webshop-products-page>
        `;

        // Vervangt oude inhoud door nieuw gerenderde inhoud.
        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(element);
    }
}

// Registreert deze class als het custom element <webshop-page-products>.
window.customElements.define("webshop-page-products", ProductsPageEntryComponent);
