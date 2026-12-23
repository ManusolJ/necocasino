export interface ActMessage {
  type: 'act';
  requestId: string;
  roundId: number;
  seq: number;
  action: string;
  input: unknown;
}
