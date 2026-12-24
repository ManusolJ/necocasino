import { parseGameMessage } from './parse-game-message';

const OPEN = { v: 1, type: 'open', requestId: 'a-1', entryChips: 100, input: {} };
const ACT = { v: 1, type: 'act', requestId: 'a-1', roundId: 7, seq: 0, action: 'wait', input: {} };

describe('parseGameMessage', () => {
  it.each([
    [OPEN],
    [ACT],
    [{ v: 1, type: 'ready' }],
    [{ v: 1, type: 'failed' }],
    [{ v: 1, type: 'revealed', requestId: 'a-1' }],
  ])('should read %o', (message) => {
    expect(parseGameMessage(JSON.stringify(message))).toEqual(message);
  });

  it.each([
    [{ ...OPEN, v: 2 }],
    [{ ...OPEN, entryChips: '100' }],
    [{ ...OPEN, requestId: undefined }],
    [{ ...ACT, seq: 0.5 }],
    [{ ...ACT, roundId: '7' }],
    [{ ...ACT, roundId: '../../logout?' }],
    [{ v: 1, type: 'other' }],
    [null],
  ])('should ignore %o', (message) => {
    expect(parseGameMessage(JSON.stringify(message))).toBeNull();
  });

  it('should ignore what is not JSON text', () => {
    expect(parseGameMessage('{')).toBeNull();
    expect(parseGameMessage(OPEN)).toBeNull();
  });
});
