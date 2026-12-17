import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailGatewayService } from './email-gateway.service';
import { env } from '../../config/env';

@Module({
  imports: [JwtModule.register({ global: true, secret: env.JWT_SECRET, signOptions: { algorithm: 'HS256' }, verifyOptions: { algorithms: ['HS256'] } })],
  controllers: [AuthController],
  providers: [AuthService, EmailGatewayService],
  exports: [AuthService, EmailGatewayService],
})
export class AuthModule {}
