import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TravelDNASchema } from 'src/models/travelDNA/travelDNA.model';
import { TravelDNAController } from './travelDNA.controller';
import { TravelDNARepository } from './travelDNA.repository';
import { TravelDNAService } from './travelDNA.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: 'TravelDNA',
        schema: TravelDNASchema,
      },
    ]),
  ],
  controllers: [TravelDNAController],
  providers: [TravelDNARepository, TravelDNAService],
  exports: [TravelDNAService],
})
export class TravelDNAModule {}
