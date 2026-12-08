import assert from "node:assert/strict";
import test from "node:test";

import {
  DurableBudgetGuard,
  createBudgetGuard,
} from "../src/budget.mjs";

test("durable budget guard reserves against a month-scoped ledger", async () => {
  const requests = [];
  const guard = new DurableBudgetGuard({
    tableName: "budget-table",
    monthlyBudgetCents: 500,
    requestReserveCents: 25,
    now: () => new Date("2026-12-08T12:00:00Z"),
    updateItem: async (request) => {
      requests.push(request);
      return true;
    },
  });

  assert.equal(await guard.reserve(), true);
  assert.deepEqual(requests[0], {
    tableName: "budget-table",
    budgetKey: "2026-12",
    monthlyBudgetCents: 500,
    requestReserveCents: 25,
  });
});

test("budget factory keeps offline tests in memory", async () => {
  const guard = createBudgetGuard({
    budgetLedgerTableName: "",
    monthlyBudgetCents: 25,
    requestReserveCents: 25,
  });

  assert.equal(await guard.reserve(), true);
  assert.equal(await guard.reserve(), false);
});
