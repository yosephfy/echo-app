// backend/src/users/user.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  OneToOne,
  Unique,
} from 'typeorm';
import { Secret } from '../secrets/secret.entity';
import { Bookmark } from '../bookmarks/bookmark.entity';
import { Streak } from '../streaks/streak.entity';
import { UserMetrics } from './user-metrics.entity';

@Entity()
@Unique(['email'])
@Unique(['handle'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  email: string;

  @Column()
  passwordHash: string;

  @Column({ default: true })
  active: boolean;

  /** User-selected or auto-assigned handle, e.g. "SilverFox42" */
  @Column({ unique: true, nullable: true })
  handle: string;

  /** Optional user-uploaded avatar URL; clients render initials when absent. */
  @Column({ type: 'varchar', nullable: true })
  avatarUrl?: string | null;

  @Column({ nullable: true })
  bio?: string;

  @OneToMany(() => Secret, (secret) => secret.author)
  secrets: Secret[];

  @OneToMany(() => Bookmark, (bookmark) => bookmark.user)
  bookmarks: Bookmark[];

  @OneToMany(() => Streak, (streak) => streak.user)
  streaks: Streak[];

  // Optional: Denormalized metrics for performance
  @OneToOne(() => UserMetrics, (metrics) => metrics.user)
  metrics?: UserMetrics;

  // Preferences moved to Settings; legacy relation removed

  reactions: any;
  tokens: any;
  caps: any;
  reports: any;
  replies: any;
  replyReactions: any;
}
