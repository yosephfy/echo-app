import { User } from '../user.entity';

export type UserDto = {
  id: string;
  email: string;
  handle: string;
  avatarUrl: string | null;
  bio: string | null;
};

export function toUserDto(user: Pick<User, 'id' | 'email' | 'handle' | 'avatarUrl' | 'bio'>): UserDto {
  return {
    id: user.id,
    email: user.email,
    handle: user.handle,
    avatarUrl: user.avatarUrl ?? null,
    bio: user.bio ?? null,
  };
}
