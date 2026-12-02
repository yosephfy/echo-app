import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ActivityModule } from './activity/activity.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { TokensModule } from './auth/tokens.module';
import { ChatModule } from './chat/chat.module';
import { EngagementModule } from './engagement/engagement.module';
import { ExploreModule } from './explore/explore.module';
import { LegalModule } from './legal/legal.module';
import { MailModule } from './mail/mail.module';
import { PostsModule } from './posts/posts.module';
import { PrismaModule } from './prisma/prisma.module';
import { RealtimeModule } from './realtime/realtime.module';
import { RelationsModule } from './relations/relations.module';
import { RepliesModule } from './replies/replies.module';
import { ReportsModule } from './reports/reports.controller';
import { StorageModule } from './storage/storage.module';
import { UsersModule } from './users/users.module';

@Module({
  controllers: [AppController],
  providers: [AppService],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    TokensModule,
    MailModule,
    StorageModule,
    RealtimeModule,
    UsersModule,
    AuthModule,
    PostsModule,
    RepliesModule,
    EngagementModule,
    ExploreModule,
    ReportsModule,
    RelationsModule,
    ActivityModule,
    ChatModule,
    LegalModule,
  ],
})
export class AppModule {}
