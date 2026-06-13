import { z } from "zod/v4";
export declare const importRowActionEnum: import("drizzle-orm/pg-core").PgEnum<["inserted", "updated", "skipped", "error"]>;
export declare const importJobRowsTable: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "import_job_rows";
    schema: undefined;
    columns: {
        id: import("drizzle-orm/pg-core").PgColumn<{
            name: "id";
            tableName: "import_job_rows";
            dataType: "number";
            columnType: "PgSerial";
            data: number;
            driverParam: number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        jobId: import("drizzle-orm/pg-core").PgColumn<{
            name: "job_id";
            tableName: "import_job_rows";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        rowIndex: import("drizzle-orm/pg-core").PgColumn<{
            name: "row_index";
            tableName: "import_job_rows";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        action: import("drizzle-orm/pg-core").PgColumn<{
            name: "action";
            tableName: "import_job_rows";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "inserted" | "updated" | "skipped" | "error";
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["inserted", "updated", "skipped", "error"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        errorMessage: import("drizzle-orm/pg-core").PgColumn<{
            name: "error_message";
            tableName: "import_job_rows";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: "pg";
}>;
export declare const insertImportJobRowSchema: z.ZodObject<{
    errorMessage: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    jobId: z.ZodInt;
    rowIndex: z.ZodInt;
    action: z.ZodEnum<{
        inserted: "inserted";
        updated: "updated";
        skipped: "skipped";
        error: "error";
    }>;
}, {
    out: {};
    in: {};
}>;
export type InsertImportJobRow = z.infer<typeof insertImportJobRowSchema>;
export type ImportJobRowRecord = typeof importJobRowsTable.$inferSelect;
//# sourceMappingURL=import_job_rows.d.ts.map