import { beforeEach, describe, expect, test, vi } from "vitest";
import { createMockDatabaseService, MockDatabaseService } from "../__helpers__/databaseService.helpers";
import { ProductReviewService } from "@api/services/ProductReviewService";

beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
});

describe("ProductReviewService", () => {
    test("hasCustomerReviewedGame returns true when customer already reviewed the game", async () => {
        // Arrange
        const mockDatabaseService: MockDatabaseService = createMockDatabaseService();
        const productReviewService: ProductReviewService = new ProductReviewService();

        mockDatabaseService.query.mockResolvedValue([
            {
                existsValue: 1,
            },
        ]);

        // Act
        const result: boolean = await productReviewService.hasCustomerReviewedGame(1, 7);

        // Assert
        expect(result).toBe(true);
        expect(mockDatabaseService.query).toHaveBeenCalledWith(
            expect.anything(),
            expect.stringContaining("FROM review"),
            1,
            7
        );
        expect(mockDatabaseService.poolConnection.release.mock.calls.length).toBeGreaterThan(0);
    });
});
