import 'reflect-metadata';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { BetsService } from '../src/bets/bets.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { WalletsService } from '../src/wallets/wallets.service.js';
import { NotFoundException } from '@nestjs/common';
import { WinsService } from '../src/wins/wins.service.js';

describe('BetsService.canPlaceBet', () => {
  let service: BetsService;
  const userId = '2ec50e96-aae5-4c91-b4fd-09a6fdda967f';
  const walletsMock = {
    findByUserId: jest.fn<WalletsService['findByUserId']>(),
  };

  beforeEach(async () => {
    walletsMock.findByUserId.mockReset();

    const module = await Test.createTestingModule({
      providers: [
        BetsService,
        { provide: WalletsService, useValue: walletsMock },
        { provide: PrismaService, useValue: {} },
        { provide: WinsService, useValue: {} },
      ],
    }).compile();

    service = module.get(BetsService);
  });

  it('allows a bet when the balance is sufficient', async () => {
    walletsMock.findByUserId.mockResolvedValue({
      id: '60909533-c1ff-42a7-adb2-36e1aa7edebb',
      userId,
      balanceCents: 1000,
    });

    await expect(service.canPlaceBet(userId, 300)).resolves.toBe(true);
    expect(walletsMock.findByUserId).toHaveBeenCalledWith(userId);
  });


   it('allows a bet equal to the balance', async () => {
    walletsMock.findByUserId.mockResolvedValue({
      id: '60909533-c1ff-42a7-adb2-36e1aa7edebb',
      userId,
      balanceCents: 1000,
    });

    await expect(service.canPlaceBet(userId, 1000)).resolves.toBe(true);
    expect(walletsMock.findByUserId).toHaveBeenCalledWith(userId);
  });

   it('returns false when the balance is insufficient', async () => {
    walletsMock.findByUserId.mockResolvedValue({
      id: '60909533-c1ff-42a7-adb2-36e1aa7edebb',
      userId,
      balanceCents: 1000,
    });

    await expect(service.canPlaceBet(userId, 1500)).resolves.toBe(false);
    expect(walletsMock.findByUserId).toHaveBeenCalledWith(userId);
  });

  it('throws when the wallet is not found', async () => {
  walletsMock.findByUserId.mockRejectedValue(
    new NotFoundException(),
  );

  await expect(
    service.canPlaceBet(userId, 300),
  ).rejects.toBeInstanceOf(NotFoundException);
});
});
