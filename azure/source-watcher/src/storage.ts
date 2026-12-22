import { createHash } from "node:crypto";
import { DefaultAzureCredential } from "@azure/identity";
import { TableClient } from "@azure/data-tables";
import type { CheckRecord } from "./lib/diff.js";
import type { CheckStore } from "./lib/watcher.js";

export const TABLE_NAME = "sourceChecks";
// Hashes of visible text. Rows under the old "source" key hold raw-HTML hashes and are never compared.
const PARTITION_KEY = "source-text";

function rowKeyFor(url: string): string {
  // Table keys cannot contain / \ # ?, so the URL is hashed; the full URL is kept in a column.
  return createHash("sha256").update(url, "utf8").digest("hex").slice(0, 32);
}

function statusCodeOf(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "statusCode" in error) {
    const code = (error as { statusCode?: unknown }).statusCode;
    return typeof code === "number" ? code : undefined;
  }
  return undefined;
}

/** Azure Table Storage implementation of CheckStore: one row per source URL, latest check wins. */
export class TableCheckStore implements CheckStore {
  private constructor(private readonly client: TableClient) {}

  /**
   * Local development / connection-string mode uses STORAGE_CONNECTION_STRING (Azurite's
   * "UseDevelopmentStorage=true"). On Azure, STORAGE_ACCOUNT_NAME selects managed identity.
   */
  static async connect(env: Record<string, string | undefined>): Promise<TableCheckStore> {
    const connectionString = env.STORAGE_CONNECTION_STRING;
    let client: TableClient;
    if (connectionString) {
      client = TableClient.fromConnectionString(connectionString, TABLE_NAME);
    } else if (env.STORAGE_ACCOUNT_NAME) {
      client = new TableClient(
        `https://${env.STORAGE_ACCOUNT_NAME}.table.core.windows.net`,
        TABLE_NAME,
        new DefaultAzureCredential(),
      );
    } else {
      throw new Error("Set STORAGE_CONNECTION_STRING (local) or STORAGE_ACCOUNT_NAME (Azure managed identity)");
    }
    try {
      await client.createTable();
    } catch (error) {
      if (statusCodeOf(error) !== 409) throw error;
    }
    return new TableCheckStore(client);
  }

  async getPrevious(urls: string[]): Promise<CheckRecord[]> {
    const records: CheckRecord[] = [];
    for (const url of urls) {
      try {
        const entity = await this.client.getEntity(PARTITION_KEY, rowKeyFor(url));
        records.push({
          url: typeof entity.url === "string" ? entity.url : url,
          checkedAt: typeof entity.checkedAt === "string" ? entity.checkedAt : "",
          httpStatus: Number(entity.httpStatus ?? 0),
          sha256: typeof entity.sha256 === "string" ? entity.sha256 : "",
        });
      } catch (error) {
        if (statusCodeOf(error) === 404) continue;
        throw error;
      }
    }
    return records;
  }

  async save(records: CheckRecord[]): Promise<void> {
    for (const record of records) {
      await this.client.upsertEntity(
        {
          partitionKey: PARTITION_KEY,
          rowKey: rowKeyFor(record.url),
          url: record.url,
          checkedAt: record.checkedAt,
          httpStatus: record.httpStatus,
          sha256: record.sha256,
        },
        "Replace",
      );
    }
  }
}
