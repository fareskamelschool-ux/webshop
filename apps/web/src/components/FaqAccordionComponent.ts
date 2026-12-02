import { html } from "@web/helpers/webComponents";

type FaqItem = {
    question: string;
    answer: string;
};

/**
 * Renders the FAQ accordion shown on the homepage.
 */
export class FaqAccordionComponent extends HTMLElement {
    private readonly _faqItems: FaqItem[] = [
        {
            question: "Hoe plaats ik een bestelling?",
            answer: "Kies een game, open de productpagina en voeg het product toe aan je winkelwagen. Daarna kun je de bestelling afronden via het afrekenproces.",
        },
        {
            question: "Welke betaalmethodes kan ik gebruiken?",
            answer: "Je kunt veilig betalen via de beschikbare betaalopties in de webshopomgeving. Tijdens het afrekenen zie je welke methodes op dat moment beschikbaar zijn.",
        },
        {
            question: "Moet ik een account hebben om te bestellen?",
            answer: "Nee, in veel gevallen kun je direct bestellen. Een account kan wel handig zijn om je gegevens en bestellingen sneller terug te vinden.",
        },
        {
            question: "Hoe snel ontvang ik mijn bestelling?",
            answer: "Digitale of direct beschikbare producten zijn meestal snel toegankelijk. De exacte levertijd hangt af van het type product en de beschikbaarheid.",
        },
        {
            question: "Wat moet ik doen als ik een probleem heb met mijn bestelling?",
            answer: "Neem contact op met de klantenservice via support@questoria.nl. Vermeld daarbij je bestelling en het probleem, zodat je sneller geholpen kunt worden.",
        },
    ];

    private _openFaqIndex: number | null = null;

    public connectedCallback(): void {
        this.attachShadow({ mode: "open" });
        this.render();
    }

    /**
     * Toggles one FAQ item open or closed.
     */
    private toggleFaqItem(index: number): void {
        this._openFaqIndex = this._openFaqIndex === index ? null : index;
        this.render();
    }

    /**
     * Renders the FAQ accordion items.
     */
    private renderFaqItems(): HTMLElement[] {
        return this._faqItems.map((item: FaqItem, index: number) => {
            const isOpen: boolean = this._openFaqIndex === index;

            return html`
                <article class="faq-item ${isOpen ? "faq-item-open" : ""}">
                    <button
                        class="faq-question"
                        type="button"
                        data-faq-index="${index}"
                        aria-expanded="${isOpen ? "true" : "false"}"
                    >
                        <span>${item.question}</span>
                        <span class="faq-icon">${isOpen ? "−" : "+"}</span>
                    </button>

                    <div class="faq-answer ${isOpen ? "faq-answer-open" : ""}">
                        <p>${item.answer}</p>
                    </div>
                </article>
            `;
        });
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

            .faq-section {
                margin-bottom: 2rem;
                background-color: #31493c;
                padding: 2rem;
                border: 1px solid #3f5d4d;
                border-radius: 10px;
                box-shadow: 0 10px 24px rgba(0, 0, 0, 0.12);
                box-sizing: border-box;
                margin-top: 1rem;
            }

            .faq-section h2 {
                margin-top: 0;
                margin-bottom: 1rem;
                color: #ffffff;
                font-size: 1.8rem;
                line-height: 1.2;
                letter-spacing: 0.01em;
                text-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
            }

            .faq-intro {
                margin-bottom: 1rem;
                color: #d7e1db;
                line-height: 1.7;
            }

            .faq-list {
                display: flex;
                flex-direction: column;
                gap: 1rem;
                margin-top: 1.5rem;
            }

            .faq-item {
                border: 1px solid #597b69;
                border-radius: 12px;
                background: linear-gradient(180deg, #486957, #3d5b4b);
                overflow: hidden;
                transition: border-color 0.2s ease, box-shadow 0.2s ease;
            }

            .faq-item-open {
                border-color: #f2d680;
                box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
            }

            .faq-question {
                width: 100%;
                border: none;
                background: transparent;
                color: #ffffff;
                padding: 1.25rem 1.5rem;
                text-align: left;
                font: inherit;
                font-size: 1.05rem;
                font-weight: 600;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 1rem;
                cursor: pointer;
            }

            .faq-question:hover {
                background-color: rgba(255, 255, 255, 0.04);
            }

            .faq-icon {
                font-size: 1.4rem;
                line-height: 1;
                color: #f2d680;
                flex-shrink: 0;
            }

            .faq-answer {
                max-height: 0;
                overflow: hidden;
                transition: max-height 0.25s ease, padding 0.25s ease;
                padding: 0 1.25rem;
            }

            .faq-answer-open {
                max-height: 260px;
                padding: 0 1.5rem 1.25rem;
            }

            .faq-answer p {
                margin: 0;
                color: #ffffff;
                line-height: 1.9;
            }

            @media (max-width: 768px) {
                .faq-section {
                    padding: 1.5rem;
                }

                .faq-section h2 {
                    font-size: 1.5rem;
                }

                .faq-question {
                    font-size: 1rem;
                    padding: 0.9rem 1rem;
                }

                .faq-answer-open {
                    padding: 0 1rem 1rem;
                }
            }
        `;

        const element: HTMLElement = html`
            <section class="faq-section" id="faq">
                <h2>Veelgestelde vragen</h2>
                <p class="faq-intro">
                    Vind snel antwoord op de meest gestelde vragen over bestellen, betalen en je account.
                </p>

                <div class="faq-list">
                    ${this.renderFaqItems()}
                </div>
            </section>
        `;

        this.shadowRoot.innerHTML = "";
        this.shadowRoot.append(style, element);

        const faqButtons: NodeListOf<HTMLButtonElement> =
            this.shadowRoot.querySelectorAll(".faq-question");

        faqButtons.forEach((button: HTMLButtonElement) => {
            button.addEventListener("click", () => {
                const rawIndex: string | null = button.getAttribute("data-faq-index");

                if (rawIndex === null) {
                    return;
                }

                this.toggleFaqItem(Number(rawIndex));
            });
        });
    }
}

window.customElements.define("webshop-faq-accordion", FaqAccordionComponent);
