import { ApiCartError, ApiCartService } from "@web/services/ApiCartService";
import { CartItem, CartService } from "@web/services/CartService";
import "@web/components/CartComponent";

const cartService: CartService = new CartService();
const apiCartService: ApiCartService = new ApiCartService();
const cartComponent: HTMLElement | null = document.querySelector("webshop-cart");
const cartRoot: ShadowRoot | null = cartComponent?.shadowRoot ?? null;
const productList: HTMLDivElement | null = cartRoot?.querySelector(".product-lijst") ?? null;
const emptyCartMessage: HTMLParagraphElement | null = cartRoot?.querySelector(".winkelwagen-leeg") ?? null;
const totalItemsElement: HTMLSpanElement | null = cartRoot?.querySelector(".overzicht-aantal") ?? null;
const totalPriceElement: HTMLSpanElement | null = cartRoot?.querySelector(".overzicht-bedrag") ?? null;
const loyaltyPointsElement: HTMLSpanElement | null = cartRoot?.querySelector(".overzicht-punten") ?? null;
const discountInputElement: HTMLInputElement | null = cartRoot?.querySelector(".kortingscode-input") ?? null;
const discountApplyButtonElement: HTMLButtonElement | null =
    cartRoot?.querySelector(".kortingscode-knop") ?? null;
const discountFeedbackElement: HTMLParagraphElement | null =
    cartRoot?.querySelector(".kortingscode-feedback") ?? null;
const discountAmountElement: HTMLSpanElement | null =
    cartRoot?.querySelector(".overzicht-korting-bedrag") ?? null;
const discountCodeElement: HTMLSpanElement | null =
    cartRoot?.querySelector(".overzicht-korting-code") ?? null;

const pendingRemovalByGameId: Set<number> = new Set();

type DiscountDefinition = {
    percentage: number;
    label: string;
};

type DiscountFeedbackTone = "success" | "error" | "info";

const validDiscountCodes: Readonly<Record<string, DiscountDefinition>> = {
    WELKOM10: {
        percentage: 0.1,
        label: "10% welkomskorting",
    },
    QUESTORIA15: {
        percentage: 0.15,
        label: "15% actiekorting",
    },
    VIP20: {
        percentage: 0.2,
        label: "20% VIP-korting",
    },
};

let activeDiscountCode: string | null = null;
let activeDiscount: DiscountDefinition | null = null;

const formatPrice: (price: number) => string = (price: number): string => `EUR ${price.toFixed(2)}`;

/**
 * Returns the loyalty points preview for the current cart total.
 * The backend awards the final points after payment.
 */
const calculateLoyaltyPoints: (totalPrice: number) => number = (totalPrice: number): number => {
    if (!Number.isFinite(totalPrice) || totalPrice <= 0) {
        return 0;
    }

    return Math.floor(totalPrice);
};

const normalizeDiscountCode: (rawCode: string) => string = (rawCode: string): string =>
    rawCode.trim().toUpperCase();

const setDiscountFeedback: (message: string, tone: DiscountFeedbackTone) => void = (
    message: string,
    tone: DiscountFeedbackTone
): void => {
    if (!discountFeedbackElement) {
        return;
    }

    discountFeedbackElement.textContent = message;
    discountFeedbackElement.classList.remove("is-success", "is-error", "is-info");

    if (tone === "success") {
        discountFeedbackElement.classList.add("is-success");

        return;
    }

    if (tone === "error") {
        discountFeedbackElement.classList.add("is-error");

        return;
    }

    discountFeedbackElement.classList.add("is-info");
};

const applyDiscountCode: (rawCode: string) => void = (rawCode: string): void => {
    const normalizedCode: string = normalizeDiscountCode(rawCode);

    if (!normalizedCode) {
        setDiscountFeedback("Vul eerst een kortingscode in.", "error");

        return;
    }

    if (!(normalizedCode in validDiscountCodes)) {
        if (activeDiscountCode) {
            setDiscountFeedback(
                `Code ${normalizedCode} is ongeldig. Huidige korting (${activeDiscountCode}) blijft actief.`,
                "error"
            );
        }
        else {
            setDiscountFeedback(`Code ${normalizedCode} is ongeldig.`, "error");
        }

        return;
    }

    const matchedDiscount: DiscountDefinition = validDiscountCodes[normalizedCode];
    activeDiscountCode = normalizedCode;
    activeDiscount = matchedDiscount;

    if (discountInputElement) {
        discountInputElement.value = normalizedCode;
    }

    setDiscountFeedback(
        `Kortingscode ${normalizedCode} toegepast (${Math.round(matchedDiscount.percentage * 100)}% korting).`,
        "success"
    );
    renderCart();
};

const bindDiscountCodeEvents: () => void = (): void => {
    if (!discountInputElement || !discountApplyButtonElement) {
        return;
    }

    discountApplyButtonElement.addEventListener("click", () => {
        applyDiscountCode(discountInputElement.value);
    });

    discountInputElement.addEventListener("keydown", (event: KeyboardEvent) => {
        if (event.key !== "Enter") {
            return;
        }

        event.preventDefault();
        applyDiscountCode(discountInputElement.value);
    });
};

const removeItemFromCart: (gameId: number) => Promise<void> = async (gameId: number): Promise<void> => {
    if (!pendingRemovalByGameId.has(gameId)) {
        pendingRemovalByGameId.add(gameId);
        renderCart();

        return;
    }

    pendingRemovalByGameId.delete(gameId);
    cartService.removeItem(gameId);
    renderCart();

    if (!apiCartService.isAuthenticated()) {
        return;
    }

    try {
        await apiCartService.removeItem(gameId);
    }
    catch (error: unknown) {
        if (error instanceof ApiCartError && error.statusCode === 404) {
            // The backend cart can already be empty for this item when local cart was leading.
            return;
        }

        console.warn("[Cart] Account cart remove sync failed", error);
    }
};

const createCartItemElement: (item: CartItem) => HTMLDivElement = (item: CartItem): HTMLDivElement => {
    const cartItem: HTMLDivElement = document.createElement("div");
    cartItem.className = "product-kaart";

    const image: HTMLImageElement = document.createElement("img");
    image.src = item.image ?? "assets/images/questoria-banner.jpg";
    image.alt = item.title;

    const info: HTMLDivElement = document.createElement("div");
    info.className = "product-info";

    const title: HTMLParagraphElement = document.createElement("p");
    title.className = "product-naam";
    title.textContent = item.title;

    const description: HTMLParagraphElement = document.createElement("p");
    description.className = "product-beschrijving";
    description.textContent = item.description;

    const quantityInfo: HTMLParagraphElement = document.createElement("p");
    quantityInfo.className = "product-aantal";
    quantityInfo.textContent = `Aantal: ${item.quantity} (digitaal product)`;

    const removalActions: HTMLDivElement = document.createElement("div");
    removalActions.className = "verwijder-acties";

    if (pendingRemovalByGameId.has(item.gameId)) {
        const confirmationText: HTMLParagraphElement = document.createElement("p");
        confirmationText.className = "verwijder-bevestiging-tekst";
        confirmationText.textContent = `Weet je zeker dat je "${item.title}" wilt verwijderen?`;

        const confirmButton: HTMLButtonElement = document.createElement("button");
        confirmButton.type = "button";
        confirmButton.className = "verwijder-knop";
        confirmButton.textContent = "Ja, verwijderen";
        confirmButton.ariaLabel = `Bevestig verwijderen van ${item.title}`;
        confirmButton.addEventListener("click", () => {
            void removeItemFromCart(item.gameId);
        });

        const cancelButton: HTMLButtonElement = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.className = "verwijder-annuleer-knop";
        cancelButton.textContent = "Annuleren";
        cancelButton.ariaLabel = `Annuleer verwijderen van ${item.title}`;
        cancelButton.addEventListener("click", () => {
            if (!pendingRemovalByGameId.has(item.gameId)) {
                return;
            }

            pendingRemovalByGameId.delete(item.gameId);
            renderCart();
        });

        removalActions.append(confirmationText, confirmButton, cancelButton);
    }
    else {
        const removeButton: HTMLButtonElement = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "verwijder-knop";
        removeButton.textContent = "Verwijderen";
        removeButton.ariaLabel = `Verwijder ${item.title} uit winkelwagen`;
        removeButton.addEventListener("click", () => {
            void removeItemFromCart(item.gameId);
        });
        removalActions.append(removeButton);
    }

    const unitPrice: HTMLParagraphElement = document.createElement("p");
    unitPrice.className = "product-prijs";
    unitPrice.textContent = `Prijs per stuk: ${formatPrice(item.price)}`;

    const subtotalPrice: HTMLParagraphElement = document.createElement("p");
    subtotalPrice.className = "product-subtotaal";
    subtotalPrice.textContent = `Subtotaal: ${formatPrice(item.price * item.quantity)}`;

    info.append(title, description, quantityInfo, removalActions, unitPrice, subtotalPrice);
    cartItem.append(image, info);

    return cartItem;
};

const renderCart: () => void = (): void => {
    if (!productList || !emptyCartMessage || !totalItemsElement || !totalPriceElement) {
        return;
    }

    const items: CartItem[] = cartService.getItems();
    productList.innerHTML = "";

    if (items.length === 0) {
        emptyCartMessage.style.display = "block";
    }
    else {
        emptyCartMessage.style.display = "none";
        items.forEach((item: CartItem) => productList.append(createCartItemElement(item)));
    }

    const totalItems: number = items.reduce((total: number, item: CartItem) => total + item.quantity, 0);
    const subtotal: number = items.reduce(
        (total: number, item: CartItem) => total + item.price * item.quantity,
        0
    );
    const discountAmount: number = activeDiscount ? subtotal * activeDiscount.percentage : 0;
    const totalPrice: number = Math.max(subtotal - discountAmount, 0);

    totalItemsElement.textContent = totalItems.toString();
    totalPriceElement.textContent = formatPrice(totalPrice);

    if (loyaltyPointsElement) {
        loyaltyPointsElement.textContent = `${calculateLoyaltyPoints(totalPrice)} punten`;
    }

    if (discountAmountElement) {
        discountAmountElement.textContent = `- ${formatPrice(discountAmount)}`;
    }

    if (discountCodeElement) {
        discountCodeElement.textContent = activeDiscountCode ?? "geen";
    }
};

bindDiscountCodeEvents();
window.addEventListener(CartService.cartUpdatedEventName, renderCart);
renderCart();
