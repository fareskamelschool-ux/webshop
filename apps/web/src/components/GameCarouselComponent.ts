import { html } from "@web/helpers/webComponents";

/**
 * Renders a reusable carousel section for homepage game collections.
 */
export class GameCarouselComponent extends HTMLElement {
    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });
        this.render();
    }

    /**
     * Scrolls the carousel track to the left.
     */
    private scrollCarouselLeft(): void {
        const track: HTMLElement | null = this.shadowRoot?.querySelector(".carousel-track") ?? null;

        track?.scrollBy({
            left: -900,
            behavior: "smooth",
        });
    }

    /**
     * Scrolls the carousel track to the right.
     */
    private scrollCarouselRight(): void {
        const track: HTMLElement | null = this.shadowRoot?.querySelector(".carousel-track") ?? null;

        track?.scrollBy({
            left: 900,
            behavior: "smooth",
        });
    }

    /**
     * Renders the component content.
     */
    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const title: string = this.getAttribute("title") ?? "Games";

        const style: HTMLStyleElement = document.createElement("style");
        style.textContent = `
            :host {
                display: block;
            }

            .products {
                background-color: #31493c;
                padding: 1.5rem;
                border: 1px solid #3f5d4d;
                box-shadow: 0 10px 22px rgba(8, 18, 13, 0.22);
                width: 100%;
                box-sizing: border-box;
                margin-top: 0;
                margin-bottom: 0.85rem;
                border-radius: 10px;
                overflow: hidden;
            }

            .products h2 {
                margin-top: 0;
                margin-bottom: 1rem;
                color: #ffffff;
                font-size: 1.7rem;
                line-height: 1.2;
                letter-spacing: 0.02em;
                text-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
            }

            .state-message {
                color: #ffffff;
                font-size: 1rem;
                padding: 1rem 0;
            }

            .error-message {
                color: #ffb4b4;
                font-weight: 600;
            }

            .games-carousel {
                display: flex;
                align-items: center;
                gap: 1rem;
                margin-top: 1rem;
            }

            .carousel-track {
                display: flex;
                gap: 1rem;
                overflow-x: auto;
                scroll-behavior: smooth;
                scrollbar-width: none;
                flex: 1;
                padding-bottom: 0.5rem;
            }

            .carousel-track::-webkit-scrollbar {
                display: none;
            }

            .carousel-button {
                width: 44px;
                height: 44px;
                border: 1px solid #d6b36b;
                background: linear-gradient(180deg, #e7c985 0%, #c99f55 100%);
                color: #263218;
                border-radius: 50%;
                font-size: 1.2rem;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.2s ease;
                box-shadow: 0 8px 16px rgba(12, 22, 16, 0.22);
            }

            .carousel-button:hover {
                background: linear-gradient(180deg, #efd9a3 0%, #d7ad62 100%);
                color: #1f2b16;
                transform: translateY(-1px);
                box-shadow: 0 12px 22px rgba(12, 22, 16, 0.28);
            }

            .carousel-button:focus-visible {
                outline: 3px solid rgba(214, 179, 107, 0.42);
                outline-offset: 3px;
            }

            ::slotted(.product-card) {
                min-width: 220px;
                max-width: 220px;
                flex: 0 0 220px;
            }

            ::slotted(.featured-product-card) {
                min-width: 280px;
                max-width: 280px;
                flex: 0 0 280px;
            }

            @media (max-width: 768px) {
                .products {
                    padding: 1.15rem;
                }

                .products h2 {
                    font-size: 1.5rem;
                }
            }
        `;

        const element: HTMLElement = html`
            <section class="products">
                <h2>${title}</h2>

                <slot name="content"></slot>

                <div class="games-carousel">
                    <button class="carousel-button" id="left-button" type="button">&lt;</button>

                    <div class="carousel-track">
                        <slot></slot>
                    </div>

                    <button class="carousel-button" id="right-button" type="button">&gt;</button>
                </div>
            </section>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);

        const leftButton: HTMLButtonElement | null = this.shadowRoot.querySelector("#left-button");
        const rightButton: HTMLButtonElement | null = this.shadowRoot.querySelector("#right-button");

        leftButton?.addEventListener("click", () => this.scrollCarouselLeft());
        rightButton?.addEventListener("click", () => this.scrollCarouselRight());
    }
}

window.customElements.define("webshop-game-carousel", GameCarouselComponent);
