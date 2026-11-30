import { Prisma, PrismaClient } from '@prisma/client';

// Чтобы Decimal корректно сериализовался в JSON
(Prisma.Decimal.prototype as any).toJSON = function () {
  return Number(this.toString());
};

export const prisma = new PrismaClient();