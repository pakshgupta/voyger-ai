import { Types } from "mongoose";
import { BaseEntity } from "../../common/database";
import { TravelDNACategory } from "./travelDNA.enums";

export interface TravelDNATrait {
  category: TravelDNACategory;

  score: number;
}

export interface TravelDNA extends BaseEntity {
  userId: Types.ObjectId;

  traits: TravelDNATrait[];

  version: number;

  lastCalculatedAt: Date;
}
