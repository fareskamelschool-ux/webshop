import { Game, ProductReview } from "@shared/types";
import { html } from "@web/helpers/webComponents";
import { ReviewService } from "@web/services/ReviewService";

type ReviewCreatedDetail = {
    gameId: number;
    review: ProductReview;
};

/**
 * Modal component for creating one game review.
 */
export class ProductReviewModalComponent extends HTMLElement {
    private readonly _reviewService: ReviewService = new ReviewService();
    private _isOpen: boolean = false;
    private _game: Game | null = null;
    private _rating: number = 5;
    private _description: string = "";
    private _isSubmitting: boolean = false;
    private _errorMessage: string = "";

    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });
        this.render();
    }

    public openForGame(game: Game): void {
        this._game = game;
        this._isOpen = true;
        this._rating = 5;
        this._description = "";
        this._errorMessage = "";
        this.render();
    }

    private close(): void {
        this._isOpen = false;
        this._isSubmitting = false;
        this._errorMessage = "";
        this.render();
    }

    private bindEvents(): void {
        if (!this.shadowRoot || !this._isOpen) {
            return;
        }

        const overlay: HTMLElement | null = this.shadowRoot.querySelector(".overlay");
        const closeButton: HTMLButtonElement | null = this.shadowRoot.querySelector("#close-review-modal");
        const cancelButton: HTMLButtonElement | null = this.shadowRoot.querySelector("#cancel-review-modal");
        const ratingSelect: HTMLSelectElement | null = this.shadowRoot.querySelector("#review-rating");
        const descriptionInput: HTMLTextAreaElement | null = this.shadowRoot.querySelector("#review-description");
        const form: HTMLFormElement | null = this.shadowRoot.querySelector("#review-form");

        overlay?.addEventListener("click", (event: Event) => {
            if ((event.target as HTMLElement).classList.contains("overlay")) {
                this.close();
            }
        });

        closeButton?.addEventListener("click", () => this.close());
        cancelButton?.addEventListener("click", () => this.close());

        ratingSelect?.addEventListener("change", () => {
            this._rating = Number.parseInt(ratingSelect.value, 10);
        });

        descriptionInput?.addEventListener("input", () => {
            this._description = descriptionInput.value;
        });

        form?.addEventListener("submit", async event => {
            event.preventDefault();
            await this.submitReview();
        });
    }

    private async submitReview(): Promise<void> {
        if (!this._game || this._isSubmitting) {
            return;
        }

        this._isSubmitting = true;
        this._errorMessage = "";
        this.render();

        try {
            const review: ProductReview = await this._reviewService.createReview(
                this._game.gameId,
                this._rating,
                this._description
            );

            this.dispatchEvent(new CustomEvent<ReviewCreatedDetail>("review-created", {
                detail: {
                    gameId: this._game.gameId,
                    review,
                },
                bubbles: true,
                composed: true,
            }));

            this.close();
        }
        catch (error: unknown) {
            this._errorMessage = error instanceof Error ? error.message : "Review plaatsen mislukt.";
            this._isSubmitting = false;
            this.render();
        }
    }

    private render(): void {
        if (!this.shadowRoot) {
            return;
        }

        const style: HTMLStyleElement = document.createElement("style");
        style.textContent = `
            :host {
                display: block;
            }

            .overlay {
                position: fixed;
                inset: 0;
                background: rgba(15, 20, 18, 0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 1rem;
                z-index: 1500;
            }

            .modal {
                width: min(100%, 500px);
                background: #ffffff;
                border-radius: 14px;
                border: 1px solid #d6e1db;
                box-shadow: 0 24px 50px rgba(10, 20, 15, 0.25);
                overflow: hidden;
            }

            .modal-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 0.75rem;
                padding: 1rem 1rem 0.75rem;
                border-bottom: 1px solid #e4ece8;
            }

            .modal-header h2 {
                margin: 0;
                font-size: 1.05rem;
                color: #21342a;
            }

            .close-button {
                border: 1px solid #c8d7cf;
                border-radius: 8px;
                background: #ffffff;
                color: #2d4639;
                font-size: 0.95rem;
                cursor: pointer;
                padding: 0.35rem 0.55rem;
            }

            .modal-body {
                padding: 1rem;
                display: flex;
                flex-direction: column;
                gap: 0.85rem;
            }

            label {
                display: flex;
                flex-direction: column;
                gap: 0.35rem;
                color: #2f4b3d;
                font-size: 0.9rem;
                font-weight: 600;
            }

            select,
            textarea {
                border: 1px solid #9db3a8;
                border-radius: 8px;
                padding: 0.58rem 0.68rem;
                font-family: inherit;
                font-size: 0.92rem;
                color: #1f1f1f;
                background: #ffffff;
            }

            textarea {
                min-height: 110px;
                resize: vertical;
            }

            .error {
                margin: 0;
                color: #b23b2a;
                font-size: 0.88rem;
                font-weight: 600;
            }

            .actions {
                display: flex;
                justify-content: flex-end;
                gap: 0.55rem;
                margin-top: 0.2rem;
            }

            .button {
                border-radius: 999px;
                padding: 0.52rem 0.88rem;
                font-size: 0.84rem;
                font-weight: 700;
                cursor: pointer;
            }

            .button.cancel {
                border: 1px solid #c8d7cf;
                background: #ffffff;
                color: #2f4b3d;
            }

            .button.submit {
                border: 1px solid #2a3f34;
                background: #31493c;
                color: #ffffff;
            }
        `;

        if (!this._isOpen || !this._game) {
            this.shadowRoot.innerHTML = "";
            this.shadowRoot.append(style);

            return;
        }

        const element: HTMLElement = html`
            <div class="overlay">
                <article class="modal" role="dialog" aria-modal="true" aria-labelledby="review-modal-title">
                    <header class="modal-header">
                        <h2 id="review-modal-title">Review voor ${this._game.title}</h2>
                        <button id="close-review-modal" class="close-button" type="button">Sluiten</button>
                    </header>

                    <form id="review-form" class="modal-body">
                        <label for="review-rating">
                            Aantal sterren
                            <select id="review-rating" name="review-rating" ${this._isSubmitting ? "disabled" : ""}>
                                <option value="5" ${this._rating === 5 ? "selected" : ""}>5 sterren</option>
                                <option value="4" ${this._rating === 4 ? "selected" : ""}>4 sterren</option>
                                <option value="3" ${this._rating === 3 ? "selected" : ""}>3 sterren</option>
                                <option value="2" ${this._rating === 2 ? "selected" : ""}>2 sterren</option>
                                <option value="1" ${this._rating === 1 ? "selected" : ""}>1 ster</option>
                            </select>
                        </label>

                        <label for="review-description">
                            Opmerking (optioneel)
                            <textarea
                                id="review-description"
                                name="review-description"
                                placeholder="Vertel kort je ervaring..."
                                ${this._isSubmitting ? "disabled" : ""}
                            >${this._description}</textarea>
                        </label>

                        ${this._errorMessage
                            ? html`<p class="error">${this._errorMessage}</p>`
                            : ""}

                        <div class="actions">
                            <button id="cancel-review-modal" class="button cancel" type="button">Annuleren</button>
                            <button class="button submit" type="submit" ${this._isSubmitting ? "disabled" : ""}>
                                ${this._isSubmitting ? "Bezig..." : "Review plaatsen"}
                            </button>
                        </div>
                    </form>
                </article>
            </div>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);
        this.bindEvents();
    }
}

window.customElements.define("product-review-modal", ProductReviewModalComponent);
