import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { BookmarksModule } from './bookmarks/bookmarks.module';
import { CapsModule } from './caps/caps.module';
import { ReactionsModule } from './reactions/reactions.module';
import { ReportsModule } from './reports/reports.module';
import { SecretsModule } from './secrets/secrets.module';
import { StreaksModule } from './streaks/streaks.module';
import { UsersModule } from './users/users.module';
import { RepliesModule } from './replies/replies.module';
import { ReplyReactionsModule } from './reply-reactions/reply-reactions.module';
import { SettingsModule } from './settings/settings.module';
import { StorageModule } from './storage/storage.module';
import { ChatModule } from './chat/chat.module';
import { MoodsModule } from './moods/moods.module';
import { TagsModule } from './tags/tags.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  controllers: [AppController],
  providers: [AppService],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env.DATABASE_URL,
        autoLoadEntities: true,
        synchronize: process.env.DB_SYNCHRONIZE === 'true',
      }),
    }),
    UsersModule,
    AuthModule,
    SecretsModule,
    ReportsModule,
    StreaksModule,
    ReactionsModule,
    CapsModule,
    BookmarksModule,
    RepliesModule,
    ReplyReactionsModule,
    SettingsModule,
    StorageModule,
    ChatModule,
    MoodsModule,
    TagsModule,

    // ... your feature modules (Users, Auth) go here
  ],
})
export class AppModule {}
