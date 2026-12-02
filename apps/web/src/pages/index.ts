import "@web/components/HomePageComponent";
import "@web/components/NavigationComponent";
import "@web/components/FooterComponent";

import { html } from "@web/helpers/webComponents";

/**
 * Renders the index page layout with a header, main content area and footer.
 */
export class IndexPageComponent extends HTMLElement {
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
        min-height: 100vh;
        font-family: "Poppins", sans-serif;
        color: #1f1f1f;
        background: linear-gradient(180deg, #eef3e9 0%, #dfe8d9 52%, #ccd9c3 100%);
        box-sizing: border-box;
        overflow-x: hidden;
    }

    .page {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        background: linear-gradient(180deg, #eef3e9 0%, #dfe8d9 52%, #ccd9c3 100%);
        width: 100%;
        box-sizing: border-box;
    }




    .page-header {
        background-color: #31493c;
        border-bottom: 1px solid #2d2d2d;
        padding: 0.75rem 3rem;
        box-sizing: border-box;
    }



    .page-content {
        width: 100%;
        max-width: 1800px;
        margin: 0 auto;
        padding: 0;
        flex: 1;
        background-color: transparent;
        box-sizing: border-box;
    }


    
    
`;

        const element: HTMLElement = html`
            <div class="page">
                <header class="page-header">
                    <webshop-navigation></webshop-navigation>
                </header>

                <main class="page-content">
                    <webshop-home-page></webshop-home-page>
                </main>

                <webshop-footer></webshop-footer>

            </div>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
    }
}

window.customElements.define("webshop-page-index", IndexPageComponent);
