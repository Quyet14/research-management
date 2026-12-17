import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { EmailGatewayService } from '../auth/email-gateway.service';

export interface AccountEmailChanged {
  to: string;
  subject: string;
  text: string;
}

@Injectable()
export class AccountEmailHandler {
  constructor(private readonly email: EmailGatewayService) {}

  async handle(event: AccountEmailChanged, _tx: Prisma.TransactionClient) {
    await this.email.send(event.to, event.subject, event.text);
  }
}
