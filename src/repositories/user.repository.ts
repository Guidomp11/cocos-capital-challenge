import { QueryFailedError } from "typeorm";
import { AppDataSource } from "../data-source.js";
import { User } from "../entities/User.js";
import { BaseRepository } from '../libs/repository.js';

export default class UserRepository extends BaseRepository<User> {
  private static instance: UserRepository;

  public static getInstance(): UserRepository {
    if (!UserRepository.instance) {
      UserRepository.instance = new UserRepository();
    }
    return UserRepository.instance;
  }

  constructor() {
    super(AppDataSource.getRepository(User));
  }

  async findUserById(id: string): Promise<User | null> {
    return this.findById(id);
  }

  async findUserByAccountNumber(accountnumber: string): Promise<User | null> {
    return this.findBy({ accountnumber });
  }
}