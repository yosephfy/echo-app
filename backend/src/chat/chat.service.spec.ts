import { ConflictException, ForbiddenException } from '@nestjs/common';
import { ChatService } from './chat.service';

describe('ChatService message boundaries', () => {
  const participants = { findOne: jest.fn() };
  const messages = { findOne: jest.fn() };
  const tokens = { findOne: jest.fn() };
  const storage = { assertChatObject: jest.fn() };
  const service = new ChatService(
    {} as any, participants as any, messages as any, tokens as any,
    {} as any, {} as any, {} as any, storage as any,
  );

  beforeEach(() => jest.clearAllMocks());

  it('rejects a non-member before reading idempotency tokens', async () => {
    participants.findOne.mockResolvedValue(null);
    await expect(service.sendMessage('intruder', 'conversation', 'hi', 'token'))
      .rejects.toBeInstanceOf(ForbiddenException);
    expect(tokens.findOne).not.toHaveBeenCalled();
  });

  it('rejects token reuse from another sender or conversation', async () => {
    participants.findOne.mockResolvedValue({ userId: 'sender' });
    tokens.findOne.mockResolvedValue({ messageId: 'old-message' });
    messages.findOne.mockResolvedValue({ id: 'old-message', authorId: 'other', conversationId: 'conversation' });
    await expect(service.sendMessage('sender', 'conversation', 'hi', 'token'))
      .rejects.toBeInstanceOf(ConflictException);
  });

  it('checks an attachment before accepting it', async () => {
    participants.findOne.mockResolvedValue({ userId: 'sender' });
    storage.assertChatObject.mockRejectedValue(new ForbiddenException());
    await expect(service.sendMessage('sender', 'conversation', '', 'token', 'https://evil.test/image.jpg', 'image/jpeg'))
      .rejects.toBeInstanceOf(ForbiddenException);
    expect(tokens.findOne).not.toHaveBeenCalled();
  });
});
