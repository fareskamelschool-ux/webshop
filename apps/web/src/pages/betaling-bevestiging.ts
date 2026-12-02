import { CartService } from "@web/services/CartService";

const ladenElement: HTMLDivElement | null = document.querySelector("#bevestiging-laden");
const succesElement: HTMLDivElement | null = document.querySelector("#bevestiging-succes");
const misluktElement: HTMLDivElement | null = document.querySelector("#bevestiging-mislukt");
const orderNumberElement: HTMLParagraphElement | null = document.querySelector("#bevestiging-ordernummer");
const loyaltyPointsElement: HTMLParagraphElement | null = document.querySelector("#bevestiging-punten");
const cartService: CartService = new CartService();

const toonSucces: (orderNumber: string, loyaltyPointsEarned: number) => void = (
    orderNumber: string,
    loyaltyPointsEarned: number
): void => {
    if (!ladenElement || !succesElement || !misluktElement) {
        return;
    }

    ladenElement.style.display = "none";
    succesElement.style.display = "block";
    misluktElement.style.display = "none";

    if (orderNumberElement) {
        orderNumberElement.textContent = `Ordernummer: ${orderNumber}`;
    }

    if (loyaltyPointsElement) {
        loyaltyPointsElement.textContent = loyaltyPointsEarned > 0
            ? `+${loyaltyPointsEarned} punten verdiend!`
            : "Log in om punten te verdienen!";
        loyaltyPointsElement.style.display = "block";
    }
};

const toonMislukt: () => void = (): void => {
    if (!ladenElement || !succesElement || !misluktElement) {
        return;
    }

    ladenElement.style.display = "none";
    succesElement.style.display = "none";
    misluktElement.style.display = "block";
};

const controleerBetaling: () => Promise<void> = async (): Promise<void> => {
    // Haal de query parameters op uit de huidige URL (bijv. ?orderId=123)

    const params: URLSearchParams = new URLSearchParams(window.location.search);
    // Zoek specifiek naar de 'orderId' parameter die de PSP heeft meegegeven na de redirect

    const orderId: string | null = params.get("orderId");
    // Als orderId null is, heeft de PSP geen orderId meegegeven in de redirect URL

    if (!orderId) {
        toonMislukt();

        return;
    }

    try {
        const response: Response = await fetch(`/api/payment/verify?orderId=${orderId}`, {
            method: "GET",
            // Dit roept verifyPayment aan in de backend
            //  die checkt bij de PSP of de betaling gelukt is.
            headers: { "Content-Type": "application/json" },
        });

        if (!response.ok) {
            toonMislukt();

            return;
        }

        const data: {
            orderId: number;
            status: string;
            orderNumber?: string;
            loyaltyPointsEarned?: number;
        } = await response.json() as {
            orderId: number;
            status: string;
            orderNumber?: string;
            loyaltyPointsEarned?: number;
        };

        const normalizedStatus: string = data.status.trim().toLowerCase();
        const isPaidStatus: boolean = ["paid", "success", "succeeded", "completed"].includes(normalizedStatus);
        // checkt of de betaling gelukt is
        const normalizedOrderNumber: string = data.orderNumber?.trim() || `ORD-${data.orderId}`;

        if (isPaidStatus) {
            cartService.clearItems();
            toonSucces(normalizedOrderNumber, data.loyaltyPointsEarned ?? 0);
        }
        else {
            toonMislukt();
        }
    }
    catch {
        toonMislukt();
    }
};

void controleerBetaling();
