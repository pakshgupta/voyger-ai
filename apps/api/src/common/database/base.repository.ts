import { Model, QueryFilter, UpdateQuery } from 'mongoose';

export abstract class BaseRepository<T> {
  constructor(private readonly model: Model<T>) {}
  create(data: Partial<T>) {
    return this.model.create(data);
  }

  findById(id: string) {
    return this.model.findById(id).exec();
  }

  findOne(filter: QueryFilter<T>) {
    return this.model.findOne(filter).exec();
  }

  findMany(filter: QueryFilter<T>) {
    return this.model.find(filter).exec();
  }

  updateById(id: string, data: UpdateQuery<T>) {
    return this.model
      .findByIdAndUpdate(id, data, {
        new: true,
      })
      .exec();
  }

  deleteById(id: string) {
    return this.model.findByIdAndDelete(id).exec();
  }

  softDeleteById(id: string) {
    return this.model
      .findByIdAndUpdate(
        id,
        {
          isDeleted: true,
          deletedAt: new Date(),
        },
        {
          new: true,
        },
      )
      .exec();
  }

  exists(filter: QueryFilter<T>) {
    return this.model.exists(filter);
  }

  count(filter: QueryFilter<T>) {
    return this.model.countDocuments(filter);
  }
}
