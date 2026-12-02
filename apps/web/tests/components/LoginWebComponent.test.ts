import userEvent, { UserEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { createMockWindowLocation, deepQuerySelector } from "../__helpers__/web.helpers";
import { LoginWebComponent } from "@web/components/LoginWebComponent";
import { AuthService } from "@web/services/AuthService";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    window.localStorage.clear();
    document.body.innerHTML = "";
});

describe("LoginWebComponent", () => {
    test("shows a validation error for invalid input", async () => {
        const component: LoginWebComponent = new LoginWebComponent();
        document.body.append(component);

        const emailInput: HTMLElement = deepQuerySelector(document, "#email")!;
        const passwordInput: HTMLElement = deepQuerySelector(document, "#password")!;
        const submitButton: HTMLElement = deepQuerySelector(document, "#submit-button")!;
        const user: UserEvent = userEvent.setup();

        await user.type(emailInput, "invalid-email");
        await user.type(passwordInput, "short");
        await user.click(submitButton);

        const feedback: HTMLElement = deepQuerySelector(document, ".feedback")!;
        expect(feedback.textContent).toContain("Vul een geldig emailadres in.");
    });

    test("renders the logged-in state when a session is already stored", () => {
        window.localStorage.setItem("questoria-auth", JSON.stringify({
            sessionId: "session-1",
            customer: {
                customerId: 7,
                email: "player@example.com",
                name: "Player One",
            },
        }));

        const component: LoginWebComponent = new LoginWebComponent();
        document.body.append(component);

        const heading: HTMLElement = deepQuerySelector(document, "h2")!;
        const logoutButton: HTMLElement = deepQuerySelector(document, "#logout-button")!;

        expect(heading.textContent).toContain("Je bent al ingelogd");
        expect(logoutButton.textContent).toContain("Uitloggen");
    });

    test("submits valid credentials through AuthService", async () => {
        createMockWindowLocation();
        const loginSpy: ReturnType<typeof vi.spyOn> = vi.spyOn(AuthService.prototype, "login").mockResolvedValue({
            sessionId: "session-2",
            customer: {
                customerId: 8,
                email: "player@example.com",
                name: "Player One",
            },
        });

        const component: LoginWebComponent = new LoginWebComponent();
        document.body.append(component);

        const emailInput: HTMLElement = deepQuerySelector(document, "#email")!;
        const passwordInput: HTMLElement = deepQuerySelector(document, "#password")!;
        const submitButton: HTMLElement = deepQuerySelector(document, "#submit-button")!;
        const user: UserEvent = userEvent.setup();

        await user.type(emailInput, "player@example.com");
        await user.type(passwordInput, "super-secret");
        await user.click(submitButton);

        expect(loginSpy).toBeCalledWith("player@example.com", "super-secret");
    });
});
