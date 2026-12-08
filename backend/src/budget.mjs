import { randomUUID } from "node:crypto";

export class InMemoryBudgetGuard {
  constructor(monthlyBudgetCents, requestReserveCents) {
    this.monthlyBudgetCents = monthlyBudgetCents;
    this.requestReserveCents = requestReserveCents;
    this.reservedCents = 0;
  }

  async reserve() {
    if (
      this.reservedCents + this.requestReserveCents >
      this.monthlyBudgetCents
    ) {
      return false;
    }
    this.reservedCents += this.requestReserveCents;
    return true;
  }
}

function monthKey(now = new Date()) {
  return now.toISOString().slice(0, 7);
}

async function dynamoUpdateItem({
  tableName,
  budgetKey,
  monthlyBudgetCents,
  requestReserveCents,
}) {
  const { DynamoDBClient, UpdateItemCommand } = await import(
    "@aws-sdk/client-dynamodb"
  );
  const { NodeHttpHandler } = await import("@smithy/node-http-handler");
  const client = new DynamoDBClient({
    maxAttempts: 1,
    requestHandler: new NodeHttpHandler({
      connectionTimeout: 3_000,
      socketTimeout: 5_000,
    }),
  });
  const result = await client.send(
    new UpdateItemCommand({
      TableName: tableName,
      Key: {
        budget_key: { S: budgetKey },
      },
      UpdateExpression:
        "SET reserved_cents = if_not_exists(reserved_cents, :zero) + :reserve, reservation_id = :reservation",
      ConditionExpression:
        "attribute_not_exists(reserved_cents) OR reserved_cents <= :remaining",
      ExpressionAttributeValues: {
        ":zero": { N: "0" },
        ":reserve": { N: String(requestReserveCents) },
        ":remaining": {
          N: String(monthlyBudgetCents - requestReserveCents),
        },
        ":reservation": { S: randomUUID() },
      },
      ReturnValues: "UPDATED_NEW",
    }),
  );
  return Boolean(result.Attributes?.reserved_cents);
}

export class DurableBudgetGuard {
  constructor({
    tableName,
    monthlyBudgetCents,
    requestReserveCents,
    budgetKeyPrefix = "",
    now = () => new Date(),
    updateItem = dynamoUpdateItem,
  }) {
    this.tableName = tableName;
    this.monthlyBudgetCents = monthlyBudgetCents;
    this.requestReserveCents = requestReserveCents;
    this.budgetKeyPrefix = budgetKeyPrefix;
    this.now = now;
    this.updateItem = updateItem;
  }

  async reserve() {
    try {
      return await this.updateItem({
        tableName: this.tableName,
        budgetKey: `${this.budgetKeyPrefix}${monthKey(this.now())}`,
        monthlyBudgetCents: this.monthlyBudgetCents,
        requestReserveCents: this.requestReserveCents,
      });
    } catch (error) {
      if (
        error?.name === "ConditionalCheckFailedException" ||
        error?.code === "ConditionalCheckFailedException"
      ) {
        return false;
      }
      throw error;
    }
  }
}

export function createBudgetGuard(config, dependencies = {}) {
  if (config.budgetLedgerTableName) {
    return new DurableBudgetGuard({
      tableName: config.budgetLedgerTableName,
      monthlyBudgetCents: config.monthlyBudgetCents,
      requestReserveCents: config.requestReserveCents,
      budgetKeyPrefix: config.budgetKeyPrefix ?? "",
      ...dependencies,
    });
  }
  return new InMemoryBudgetGuard(
    config.monthlyBudgetCents,
    config.requestReserveCents,
  );
}
