declare module '@paystack/inline-js' {
  type TransactionResponse = { reference: string; message?: string; id?: number };
  type ResumeCallbacks = {
    onSuccess?: (response: TransactionResponse) => void | Promise<void>;
    onCancel?: () => void;
  };
  export default class PaystackPop {
    resumeTransaction(accessCode: string, callbacks?: ResumeCallbacks): unknown;
  }
}
