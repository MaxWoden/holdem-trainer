import { Injectable } from '@nestjs/common';

@Injectable()
export class GamesService {
  findAll() {
    return [
      { id: 1, name: 'Slots', slug: 'slots' },
      { id: 2, name: 'Roulette', slug: 'roulette' },
    ];
  }
}
