import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { HttpClientService } from './services/http-client.service';

@Module({
  imports: [
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 5,
    }),
  ],

  providers: [HttpClientService],
  exports: [HttpClientService],
})
export class SharedHttpModule {}
