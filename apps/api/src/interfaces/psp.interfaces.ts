export interface PaymentCreateRequest {
    currency: string;
    value: number;
    description: string;
    redirectUrl: string;
}

export interface PaymentCreateResponse {
    transactionId: string;
}

export interface PaymentGetResponse {
    status: string;
}

export interface PaymentModel {
    transactionId: string;
    currency: string;
    value: number;
    description: string;
    redirectUrl: string;
    status: string;
    createdAt: string;
    updatedAt: string;
}
