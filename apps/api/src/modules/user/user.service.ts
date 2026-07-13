import { Injectable } from '@nestjs/common';
import { UserRepository } from './user.repository';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}
  create(data: any) {
    return this.userRepository.create(data);
  }
  findById(id: string) {
    return this.userRepository.findById(id);
  }
  findByEmail(email: string) {
    return this.userRepository.findByEmail(email);
  }
  update(id: string, data: any) {
    return this.userRepository.updateById(id, data);
  }
  delete(id: string) {
    return this.userRepository.deleteById(id);
  }
}
