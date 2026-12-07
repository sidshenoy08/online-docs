#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0949c0a4d9df51f80adc5b9bf4a508e56c381d85ba1905f28589f06379e71c24/contract';
import startContract from '../../snapshots/0949c0a4d9df51f80adc5b9bf4a508e56c381d85ba1905f28589f06379e71c24/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/cf68fc648f2209c5bb0a9360e609421115db987cfd0c86e2cbb554221b354631/contract';
import endContract from '../../snapshots/cf68fc648f2209c5bb0a9360e609421115db987cfd0c86e2cbb554221b354631/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'Document',
        column: 'collaborators',
        type: 'int4[]',
        temporaryDefault: sql`'{}'`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Document',
        constraint: 'Document_collaborators_elem_not_null_17f87da4',
        expression: sql`array_position("collaborators", NULL) IS NULL`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
