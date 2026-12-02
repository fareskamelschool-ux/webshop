import { ProductReview } from "@shared/types";
import { html } from "@web/helpers/webComponents";

/**
 * Renders the reviews section for a product page.
 */
export class ProductReviewsComponent extends HTMLElement {
    private _reviews: ProductReview[] = [];
    private _isLoading: boolean = false;
    private _hasError: boolean = false;

    private isDebugEnabled(): boolean {
        return typeof window !== "undefined" && window.localStorage.getItem("debugReviews") === "1";
    }

    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });
        this.render();
    }

    public set reviews(value: ProductReview[]) {
        this._reviews = value;

        if (this.isDebugEnabled()) {
            console.log("[ProductReviews] set reviews", {
                count: value.length,
                firstReview: value[0] ?? null,
            });
        }

        this.render();
    }

    public set isLoading(value: boolean) {
        this._isLoading = value;

        if (this.isDebugEnabled()) {
            console.log("[ProductReviews] set isLoading", value);
        }

        this.render();
    }

    public set hasError(value: boolean) {
        this._hasError = value;

        if (this.isDebugEnabled()) {
            console.log("[ProductReviews] set hasError", value);
        }

        this.render();
    }

    private getAverageRating(): number {
        if (this._reviews.length === 0) {
            return 0;
        }

        const totalRating: number = this._reviews.reduce(
            (total: number, review: ProductReview) => total + review.rating,
            0
        );

        return totalRating / this._reviews.length;
    }

    private getRoundedAverageRating(): number {
        return Math.round(this.getAverageRating());
    }

    private renderStars(rating: number): string {
        const safeRating: number = Math.max(0, Math.min(5, Math.round(rating)));

        return "★".repeat(safeRating) + "☆".repeat(5 - safeRating);
    }

    private renderBody(): HTMLElement {
        if (this._isLoading) {
            if (this.isDebugEnabled()) {
                console.log("[ProductReviews] renderBody: loading");
            }

            return html`<p class="state-message loading">Reviews worden geladen...</p>`;
        }

        if (this._hasError) {
            if (this.isDebugEnabled()) {
                console.log("[ProductReviews] renderBody: error");
            }

            return html`<p class="state-message error-message">Reviews konden niet worden geladen.</p>`;
        }

        const roundedAverageRating: number = this.getRoundedAverageRating();

        return html`
            <div class="review-summary">
                <p class="summary-text">Gemiddeld is ons game beoordeeld:</p>
                <p class="review-stars" aria-label="${roundedAverageRating} van 5 sterren">
                    ${this.renderStars(roundedAverageRating)}
                </p>
            </div>
        `;
    }

    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        if (this.isDebugEnabled()) {
            console.groupCollapsed("[ProductReviews] render");
            console.log("state", {
                reviewsCount: this._reviews.length,
                isLoading: this._isLoading,
                hasError: this._hasError,
            });
        }

        const style: HTMLStyleElement = document.createElement("style");
        style.textContent = `
            :host {
                display: block;
            }

            .reviews {
                background-color: #ffffff;
                border: 1px solid #d8e0dc;
                border-radius: 18px;
                box-shadow: 0 18px 40px rgba(49, 73, 60, 0.08);
                padding: 1.6rem;
                display: flex;
                flex-direction: column;
                gap: 15px;
            }

            .reviews h2 {
                margin: 0;
                color: #21342a;
                font-size: 1.5rem;
            }

            .state-message {
                margin: 0;
                color: #4d5e55;
                line-height: 1.7;
            }

            .review-summary {
                display: flex;
                flex-direction: column;
                gap: 10px;
            }

            .summary-text {
                margin: 0;
                color: #4d5e55;
                font-size: 1.2rem;
            }

            .review-stars {
                margin: 0;
                color: #d19100;
                font-size: 2.5rem;
                line-height: 100%;
                letter-spacing: 0.08em;
                font-weight: 700;
            }

            .error-message {
                color: #b23b2a;
            }

            .state-message.loading {
                font-style: italic;
                opacity: 0.8;
            }
        `;

        const element: HTMLElement = html`
            <section class="reviews">
                <h2>Reviews</h2>
                ${this.renderBody()}
            </section>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);

        if (this.isDebugEnabled()) {
            console.groupEnd();
        }
    }
}

window.customElements.define("product-reviews", ProductReviewsComponent);
