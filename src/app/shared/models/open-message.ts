export interface OpenMessage {
  type: 'open';
  requestId: string;
  entryChips: number;
  input: unknown;
}
