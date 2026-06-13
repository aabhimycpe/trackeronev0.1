import { z } from "zod/v4";
export declare const statusEnum: import("drizzle-orm/pg-core").PgEnum<["built", "not_built", "in_progress", "tbd", "na"]>;
export declare const featureStatusesTable: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "feature_statuses";
    schema: undefined;
    columns: {
        id: import("drizzle-orm/pg-core").PgColumn<{
            name: "id";
            tableName: "feature_statuses";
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
        featureId: import("drizzle-orm/pg-core").PgColumn<{
            name: "feature_id";
            tableName: "feature_statuses";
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
        productId: import("drizzle-orm/pg-core").PgColumn<{
            name: "product_id";
            tableName: "feature_statuses";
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
        status: import("drizzle-orm/pg-core").PgColumn<{
            name: "status";
            tableName: "feature_statuses";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "tbd" | "na" | "built" | "not_built" | "in_progress";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["built", "not_built", "in_progress", "tbd", "na"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        updatedAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "updated_at";
            tableName: "feature_statuses";
            dataType: "date";
            columnType: "PgTimestamp";
            data: Date;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
    };
    dialect: "pg";
}>;
export declare const insertFeatureStatusSchema: z.ZodObject<{
    featureId: z.ZodInt;
    productId: z.ZodInt;
    status: z.ZodOptional<z.ZodEnum<{
        tbd: "tbd";
        na: "na";
        built: "built";
        not_built: "not_built";
        in_progress: "in_progress";
    }>>;
}, {
    out: {};
    in: {};
}>;
export type InsertFeatureStatus = z.infer<typeof insertFeatureStatusSchema>;
export type FeatureStatus = typeof featureStatusesTable.$inferSelect;
//# sourceMappingURL=feature_statuses.d.ts.map