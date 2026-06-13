import type { QueryKey, UseMutationOptions, UseMutationResult, UseQueryOptions, UseQueryResult } from '@tanstack/react-query';
import type { AssignFeatureParams, Assignment, AssignmentInput, BulkDeleteFeaturesInput, BulkDeleteFeaturesParams, BulkDeleteResult, CategoryStats, ChangePasswordRequest, CommitImportParams, CommitImportRequest, CreateFeatureParams, CreateUserRequest, CurrentUser, CustomColumn, DeleteCustomColumnParams, DeleteFeatureParams, DeleteTeamMemberParams, ExportFeaturesParams, Feature, FeatureCreate, FeatureDetail, FeatureListResponse, FeatureStatus, FeatureUpdate, FilterOptions, GetAnalyticsByCategoryParams, GetAnalyticsByPhaseParams, GetAnalyticsByStatusParams, GetAnalyticsOverviewParams, GetFeatureParams, GetFilterOptionsParams, GetImportJobParams, GetTeamInsightsParams, HealthStatus, ImportJob, ImportPreview, ListCustomColumnsParams, ListFeaturesParams, ListImportJobsParams, ListTeamMembersParams, LoginRequest, OverviewStats, PhaseStats, PreviewImportParams, Product, ProductInput, ProductTrackerStats, ProductUpdate, StatusStats, StatusUpdate, TeamMember, TeamMemberInput, TeamMemberInsight, TeamMemberUpdate, Tracker, TrackerInput, TrackerUpdate, UnassignFeatureParams, UpdateFeatureParams, UpdateFeatureStatusParams, UpdateTeamMemberParams, UpdateUserRequest, User } from './api.schemas';
import { customFetch } from '../custom-fetch';
import type { ErrorType, BodyType } from '../custom-fetch';
type AwaitedInput<T> = PromiseLike<T> | T;
type Awaited<O> = O extends AwaitedInput<infer T> ? T : never;
type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];
export declare const getHealthCheckUrl: () => string;
/**
 * Returns server health status
 * @summary Health check
 */
export declare const healthCheck: (options?: RequestInit) => Promise<HealthStatus>;
export declare const getHealthCheckQueryKey: () => readonly ["/api/healthz"];
export declare const getHealthCheckQueryOptions: <TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData> & {
    queryKey: QueryKey;
};
export type HealthCheckQueryResult = NonNullable<Awaited<ReturnType<typeof healthCheck>>>;
export type HealthCheckQueryError = ErrorType<unknown>;
/**
 * @summary Health check
 */
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getListProductsUrl: () => string;
/**
 * @summary List all products
 */
export declare const listProducts: (options?: RequestInit) => Promise<Product[]>;
export declare const getListProductsQueryKey: () => readonly ["/api/products"];
export declare const getListProductsQueryOptions: <TData = Awaited<ReturnType<typeof listProducts>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listProducts>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listProducts>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListProductsQueryResult = NonNullable<Awaited<ReturnType<typeof listProducts>>>;
export type ListProductsQueryError = ErrorType<unknown>;
/**
 * @summary List all products
 */
export declare function useListProducts<TData = Awaited<ReturnType<typeof listProducts>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listProducts>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getCreateProductUrl: () => string;
/**
 * @summary Create a product (superadmin only). A default tracker is created with it.
 */
export declare const createProduct: (productInput: ProductInput, options?: RequestInit) => Promise<Product>;
export declare const getCreateProductMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createProduct>>, TError, {
        data: BodyType<ProductInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createProduct>>, TError, {
    data: BodyType<ProductInput>;
}, TContext>;
export type CreateProductMutationResult = NonNullable<Awaited<ReturnType<typeof createProduct>>>;
export type CreateProductMutationBody = BodyType<ProductInput>;
export type CreateProductMutationError = ErrorType<void>;
/**
* @summary Create a product (superadmin only). A default tracker is created with it.
*/
export declare const useCreateProduct: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createProduct>>, TError, {
        data: BodyType<ProductInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof createProduct>>, TError, {
    data: BodyType<ProductInput>;
}, TContext>;
export declare const getUpdateProductUrl: (id: number) => string;
/**
 * @summary Rename or edit a product (superadmin only)
 */
export declare const updateProduct: (id: number, productUpdate: ProductUpdate, options?: RequestInit) => Promise<Product>;
export declare const getUpdateProductMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateProduct>>, TError, {
        id: number;
        data: BodyType<ProductUpdate>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateProduct>>, TError, {
    id: number;
    data: BodyType<ProductUpdate>;
}, TContext>;
export type UpdateProductMutationResult = NonNullable<Awaited<ReturnType<typeof updateProduct>>>;
export type UpdateProductMutationBody = BodyType<ProductUpdate>;
export type UpdateProductMutationError = ErrorType<void>;
/**
* @summary Rename or edit a product (superadmin only)
*/
export declare const useUpdateProduct: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateProduct>>, TError, {
        id: number;
        data: BodyType<ProductUpdate>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateProduct>>, TError, {
    id: number;
    data: BodyType<ProductUpdate>;
}, TContext>;
export declare const getDeleteProductUrl: (id: number) => string;
/**
 * @summary Delete a product and all its trackers and data (superadmin only)
 */
export declare const deleteProduct: (id: number, options?: RequestInit) => Promise<void>;
export declare const getDeleteProductMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteProduct>>, TError, {
        id: number;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteProduct>>, TError, {
    id: number;
}, TContext>;
export type DeleteProductMutationResult = NonNullable<Awaited<ReturnType<typeof deleteProduct>>>;
export type DeleteProductMutationError = ErrorType<void>;
/**
* @summary Delete a product and all its trackers and data (superadmin only)
*/
export declare const useDeleteProduct: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteProduct>>, TError, {
        id: number;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof deleteProduct>>, TError, {
    id: number;
}, TContext>;
export declare const getListTrackersUrl: (id: number) => string;
/**
 * @summary List trackers for a product
 */
export declare const listTrackers: (id: number, options?: RequestInit) => Promise<Tracker[]>;
export declare const getListTrackersQueryKey: (id: number) => readonly [`/api/products/${number}/trackers`];
export declare const getListTrackersQueryOptions: <TData = Awaited<ReturnType<typeof listTrackers>>, TError = ErrorType<unknown>>(id: number, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listTrackers>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listTrackers>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListTrackersQueryResult = NonNullable<Awaited<ReturnType<typeof listTrackers>>>;
export type ListTrackersQueryError = ErrorType<unknown>;
/**
 * @summary List trackers for a product
 */
export declare function useListTrackers<TData = Awaited<ReturnType<typeof listTrackers>>, TError = ErrorType<unknown>>(id: number, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listTrackers>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getCreateTrackerUrl: (id: number) => string;
/**
 * @summary Create a tracker under a product (superadmin only)
 */
export declare const createTracker: (id: number, trackerInput: TrackerInput, options?: RequestInit) => Promise<Tracker>;
export declare const getCreateTrackerMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createTracker>>, TError, {
        id: number;
        data: BodyType<TrackerInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createTracker>>, TError, {
    id: number;
    data: BodyType<TrackerInput>;
}, TContext>;
export type CreateTrackerMutationResult = NonNullable<Awaited<ReturnType<typeof createTracker>>>;
export type CreateTrackerMutationBody = BodyType<TrackerInput>;
export type CreateTrackerMutationError = ErrorType<void>;
/**
* @summary Create a tracker under a product (superadmin only)
*/
export declare const useCreateTracker: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createTracker>>, TError, {
        id: number;
        data: BodyType<TrackerInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof createTracker>>, TError, {
    id: number;
    data: BodyType<TrackerInput>;
}, TContext>;
export declare const getUpdateTrackerUrl: (id: number) => string;
/**
 * @summary Rename or edit a tracker (superadmin only)
 */
export declare const updateTracker: (id: number, trackerUpdate: TrackerUpdate, options?: RequestInit) => Promise<Tracker>;
export declare const getUpdateTrackerMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateTracker>>, TError, {
        id: number;
        data: BodyType<TrackerUpdate>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateTracker>>, TError, {
    id: number;
    data: BodyType<TrackerUpdate>;
}, TContext>;
export type UpdateTrackerMutationResult = NonNullable<Awaited<ReturnType<typeof updateTracker>>>;
export type UpdateTrackerMutationBody = BodyType<TrackerUpdate>;
export type UpdateTrackerMutationError = ErrorType<void>;
/**
* @summary Rename or edit a tracker (superadmin only)
*/
export declare const useUpdateTracker: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateTracker>>, TError, {
        id: number;
        data: BodyType<TrackerUpdate>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateTracker>>, TError, {
    id: number;
    data: BodyType<TrackerUpdate>;
}, TContext>;
export declare const getDeleteTrackerUrl: (id: number) => string;
/**
 * @summary Delete a tracker and all its data (superadmin only)
 */
export declare const deleteTracker: (id: number, options?: RequestInit) => Promise<void>;
export declare const getDeleteTrackerMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteTracker>>, TError, {
        id: number;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteTracker>>, TError, {
    id: number;
}, TContext>;
export type DeleteTrackerMutationResult = NonNullable<Awaited<ReturnType<typeof deleteTracker>>>;
export type DeleteTrackerMutationError = ErrorType<void>;
/**
* @summary Delete a tracker and all its data (superadmin only)
*/
export declare const useDeleteTracker: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteTracker>>, TError, {
        id: number;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof deleteTracker>>, TError, {
    id: number;
}, TContext>;
export declare const getCreateFeatureUrl: (params: CreateFeatureParams) => string;
/**
 * @summary Create a single feature in a tracker
 */
export declare const createFeature: (featureCreate: FeatureCreate, params: CreateFeatureParams, options?: RequestInit) => Promise<FeatureDetail>;
export declare const getCreateFeatureMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createFeature>>, TError, {
        data: BodyType<FeatureCreate>;
        params: CreateFeatureParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createFeature>>, TError, {
    data: BodyType<FeatureCreate>;
    params: CreateFeatureParams;
}, TContext>;
export type CreateFeatureMutationResult = NonNullable<Awaited<ReturnType<typeof createFeature>>>;
export type CreateFeatureMutationBody = BodyType<FeatureCreate>;
export type CreateFeatureMutationError = ErrorType<void>;
/**
* @summary Create a single feature in a tracker
*/
export declare const useCreateFeature: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createFeature>>, TError, {
        data: BodyType<FeatureCreate>;
        params: CreateFeatureParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof createFeature>>, TError, {
    data: BodyType<FeatureCreate>;
    params: CreateFeatureParams;
}, TContext>;
export declare const getListFeaturesUrl: (params?: ListFeaturesParams) => string;
/**
 * @summary List features with filters
 */
export declare const listFeatures: (params?: ListFeaturesParams, options?: RequestInit) => Promise<FeatureListResponse>;
export declare const getListFeaturesQueryKey: (params?: ListFeaturesParams) => readonly ["/api/features", ...ListFeaturesParams[]];
export declare const getListFeaturesQueryOptions: <TData = Awaited<ReturnType<typeof listFeatures>>, TError = ErrorType<unknown>>(params?: ListFeaturesParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listFeatures>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listFeatures>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListFeaturesQueryResult = NonNullable<Awaited<ReturnType<typeof listFeatures>>>;
export type ListFeaturesQueryError = ErrorType<unknown>;
/**
 * @summary List features with filters
 */
export declare function useListFeatures<TData = Awaited<ReturnType<typeof listFeatures>>, TError = ErrorType<unknown>>(params?: ListFeaturesParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listFeatures>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetFeatureUrl: (id: number, params: GetFeatureParams) => string;
/**
 * @summary Get a single feature
 */
export declare const getFeature: (id: number, params: GetFeatureParams, options?: RequestInit) => Promise<FeatureDetail>;
export declare const getGetFeatureQueryKey: (id: number, params?: GetFeatureParams) => readonly [`/api/features/${number}`, ...GetFeatureParams[]];
export declare const getGetFeatureQueryOptions: <TData = Awaited<ReturnType<typeof getFeature>>, TError = ErrorType<void>>(id: number, params: GetFeatureParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getFeature>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getFeature>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetFeatureQueryResult = NonNullable<Awaited<ReturnType<typeof getFeature>>>;
export type GetFeatureQueryError = ErrorType<void>;
/**
 * @summary Get a single feature
 */
export declare function useGetFeature<TData = Awaited<ReturnType<typeof getFeature>>, TError = ErrorType<void>>(id: number, params: GetFeatureParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getFeature>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getUpdateFeatureUrl: (id: number, params: UpdateFeatureParams) => string;
/**
 * @summary Update editable fields of a feature
 */
export declare const updateFeature: (id: number, featureUpdate: FeatureUpdate, params: UpdateFeatureParams, options?: RequestInit) => Promise<Feature>;
export declare const getUpdateFeatureMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateFeature>>, TError, {
        id: number;
        data: BodyType<FeatureUpdate>;
        params: UpdateFeatureParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateFeature>>, TError, {
    id: number;
    data: BodyType<FeatureUpdate>;
    params: UpdateFeatureParams;
}, TContext>;
export type UpdateFeatureMutationResult = NonNullable<Awaited<ReturnType<typeof updateFeature>>>;
export type UpdateFeatureMutationBody = BodyType<FeatureUpdate>;
export type UpdateFeatureMutationError = ErrorType<void>;
/**
* @summary Update editable fields of a feature
*/
export declare const useUpdateFeature: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateFeature>>, TError, {
        id: number;
        data: BodyType<FeatureUpdate>;
        params: UpdateFeatureParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateFeature>>, TError, {
    id: number;
    data: BodyType<FeatureUpdate>;
    params: UpdateFeatureParams;
}, TContext>;
export declare const getDeleteFeatureUrl: (id: number, params: DeleteFeatureParams) => string;
/**
 * @summary Permanently delete a feature row (superadmin only)
 */
export declare const deleteFeature: (id: number, params: DeleteFeatureParams, options?: RequestInit) => Promise<void>;
export declare const getDeleteFeatureMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteFeature>>, TError, {
        id: number;
        params: DeleteFeatureParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteFeature>>, TError, {
    id: number;
    params: DeleteFeatureParams;
}, TContext>;
export type DeleteFeatureMutationResult = NonNullable<Awaited<ReturnType<typeof deleteFeature>>>;
export type DeleteFeatureMutationError = ErrorType<void>;
/**
* @summary Permanently delete a feature row (superadmin only)
*/
export declare const useDeleteFeature: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteFeature>>, TError, {
        id: number;
        params: DeleteFeatureParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof deleteFeature>>, TError, {
    id: number;
    params: DeleteFeatureParams;
}, TContext>;
export declare const getBulkDeleteFeaturesUrl: (params: BulkDeleteFeaturesParams) => string;
/**
 * @summary Permanently delete multiple feature rows (superadmin only)
 */
export declare const bulkDeleteFeatures: (bulkDeleteFeaturesInput: BulkDeleteFeaturesInput, params: BulkDeleteFeaturesParams, options?: RequestInit) => Promise<BulkDeleteResult>;
export declare const getBulkDeleteFeaturesMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof bulkDeleteFeatures>>, TError, {
        data: BodyType<BulkDeleteFeaturesInput>;
        params: BulkDeleteFeaturesParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof bulkDeleteFeatures>>, TError, {
    data: BodyType<BulkDeleteFeaturesInput>;
    params: BulkDeleteFeaturesParams;
}, TContext>;
export type BulkDeleteFeaturesMutationResult = NonNullable<Awaited<ReturnType<typeof bulkDeleteFeatures>>>;
export type BulkDeleteFeaturesMutationBody = BodyType<BulkDeleteFeaturesInput>;
export type BulkDeleteFeaturesMutationError = ErrorType<void>;
/**
* @summary Permanently delete multiple feature rows (superadmin only)
*/
export declare const useBulkDeleteFeatures: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof bulkDeleteFeatures>>, TError, {
        data: BodyType<BulkDeleteFeaturesInput>;
        params: BulkDeleteFeaturesParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof bulkDeleteFeatures>>, TError, {
    data: BodyType<BulkDeleteFeaturesInput>;
    params: BulkDeleteFeaturesParams;
}, TContext>;
export declare const getListCustomColumnsUrl: (params: ListCustomColumnsParams) => string;
/**
 * @summary List registered custom columns
 */
export declare const listCustomColumns: (params: ListCustomColumnsParams, options?: RequestInit) => Promise<CustomColumn[]>;
export declare const getListCustomColumnsQueryKey: (params?: ListCustomColumnsParams) => readonly ["/api/custom-columns", ...ListCustomColumnsParams[]];
export declare const getListCustomColumnsQueryOptions: <TData = Awaited<ReturnType<typeof listCustomColumns>>, TError = ErrorType<unknown>>(params: ListCustomColumnsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listCustomColumns>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listCustomColumns>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListCustomColumnsQueryResult = NonNullable<Awaited<ReturnType<typeof listCustomColumns>>>;
export type ListCustomColumnsQueryError = ErrorType<unknown>;
/**
 * @summary List registered custom columns
 */
export declare function useListCustomColumns<TData = Awaited<ReturnType<typeof listCustomColumns>>, TError = ErrorType<unknown>>(params: ListCustomColumnsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listCustomColumns>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getDeleteCustomColumnUrl: (params: DeleteCustomColumnParams) => string;
/**
 * @summary Permanently delete a custom column and all its values (superadmin only)
 */
export declare const deleteCustomColumn: (params: DeleteCustomColumnParams, options?: RequestInit) => Promise<void>;
export declare const getDeleteCustomColumnMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteCustomColumn>>, TError, {
        params: DeleteCustomColumnParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteCustomColumn>>, TError, {
    params: DeleteCustomColumnParams;
}, TContext>;
export type DeleteCustomColumnMutationResult = NonNullable<Awaited<ReturnType<typeof deleteCustomColumn>>>;
export type DeleteCustomColumnMutationError = ErrorType<void>;
/**
* @summary Permanently delete a custom column and all its values (superadmin only)
*/
export declare const useDeleteCustomColumn: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteCustomColumn>>, TError, {
        params: DeleteCustomColumnParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof deleteCustomColumn>>, TError, {
    params: DeleteCustomColumnParams;
}, TContext>;
export declare const getUpdateFeatureStatusUrl: (id: number, params: UpdateFeatureStatusParams) => string;
/**
 * @summary Update the single status of a feature
 */
export declare const updateFeatureStatus: (id: number, statusUpdate: StatusUpdate, params: UpdateFeatureStatusParams, options?: RequestInit) => Promise<FeatureStatus>;
export declare const getUpdateFeatureStatusMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateFeatureStatus>>, TError, {
        id: number;
        data: BodyType<StatusUpdate>;
        params: UpdateFeatureStatusParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateFeatureStatus>>, TError, {
    id: number;
    data: BodyType<StatusUpdate>;
    params: UpdateFeatureStatusParams;
}, TContext>;
export type UpdateFeatureStatusMutationResult = NonNullable<Awaited<ReturnType<typeof updateFeatureStatus>>>;
export type UpdateFeatureStatusMutationBody = BodyType<StatusUpdate>;
export type UpdateFeatureStatusMutationError = ErrorType<void>;
/**
* @summary Update the single status of a feature
*/
export declare const useUpdateFeatureStatus: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateFeatureStatus>>, TError, {
        id: number;
        data: BodyType<StatusUpdate>;
        params: UpdateFeatureStatusParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateFeatureStatus>>, TError, {
    id: number;
    data: BodyType<StatusUpdate>;
    params: UpdateFeatureStatusParams;
}, TContext>;
export declare const getAssignFeatureUrl: (id: number, params: AssignFeatureParams) => string;
/**
 * @summary Assign a feature to a team member
 */
export declare const assignFeature: (id: number, assignmentInput: AssignmentInput, params: AssignFeatureParams, options?: RequestInit) => Promise<Assignment>;
export declare const getAssignFeatureMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof assignFeature>>, TError, {
        id: number;
        data: BodyType<AssignmentInput>;
        params: AssignFeatureParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof assignFeature>>, TError, {
    id: number;
    data: BodyType<AssignmentInput>;
    params: AssignFeatureParams;
}, TContext>;
export type AssignFeatureMutationResult = NonNullable<Awaited<ReturnType<typeof assignFeature>>>;
export type AssignFeatureMutationBody = BodyType<AssignmentInput>;
export type AssignFeatureMutationError = ErrorType<void>;
/**
* @summary Assign a feature to a team member
*/
export declare const useAssignFeature: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof assignFeature>>, TError, {
        id: number;
        data: BodyType<AssignmentInput>;
        params: AssignFeatureParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof assignFeature>>, TError, {
    id: number;
    data: BodyType<AssignmentInput>;
    params: AssignFeatureParams;
}, TContext>;
export declare const getUnassignFeatureUrl: (id: number, params: UnassignFeatureParams) => string;
/**
 * @summary Remove assignment from a feature
 */
export declare const unassignFeature: (id: number, params: UnassignFeatureParams, options?: RequestInit) => Promise<void>;
export declare const getUnassignFeatureMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof unassignFeature>>, TError, {
        id: number;
        params: UnassignFeatureParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof unassignFeature>>, TError, {
    id: number;
    params: UnassignFeatureParams;
}, TContext>;
export type UnassignFeatureMutationResult = NonNullable<Awaited<ReturnType<typeof unassignFeature>>>;
export type UnassignFeatureMutationError = ErrorType<unknown>;
/**
* @summary Remove assignment from a feature
*/
export declare const useUnassignFeature: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof unassignFeature>>, TError, {
        id: number;
        params: UnassignFeatureParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof unassignFeature>>, TError, {
    id: number;
    params: UnassignFeatureParams;
}, TContext>;
export declare const getGetFilterOptionsUrl: (params?: GetFilterOptionsParams) => string;
/**
 * @summary Get all filter dropdown options
 */
export declare const getFilterOptions: (params?: GetFilterOptionsParams, options?: RequestInit) => Promise<FilterOptions>;
export declare const getGetFilterOptionsQueryKey: (params?: GetFilterOptionsParams) => readonly ["/api/filters/options", ...GetFilterOptionsParams[]];
export declare const getGetFilterOptionsQueryOptions: <TData = Awaited<ReturnType<typeof getFilterOptions>>, TError = ErrorType<unknown>>(params?: GetFilterOptionsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getFilterOptions>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getFilterOptions>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetFilterOptionsQueryResult = NonNullable<Awaited<ReturnType<typeof getFilterOptions>>>;
export type GetFilterOptionsQueryError = ErrorType<unknown>;
/**
 * @summary Get all filter dropdown options
 */
export declare function useGetFilterOptions<TData = Awaited<ReturnType<typeof getFilterOptions>>, TError = ErrorType<unknown>>(params?: GetFilterOptionsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getFilterOptions>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetAnalyticsOverviewUrl: (params?: GetAnalyticsOverviewParams) => string;
/**
 * @summary Overall completion summary
 */
export declare const getAnalyticsOverview: (params?: GetAnalyticsOverviewParams, options?: RequestInit) => Promise<OverviewStats>;
export declare const getGetAnalyticsOverviewQueryKey: (params?: GetAnalyticsOverviewParams) => readonly ["/api/analytics/overview", ...GetAnalyticsOverviewParams[]];
export declare const getGetAnalyticsOverviewQueryOptions: <TData = Awaited<ReturnType<typeof getAnalyticsOverview>>, TError = ErrorType<unknown>>(params?: GetAnalyticsOverviewParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsOverview>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsOverview>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetAnalyticsOverviewQueryResult = NonNullable<Awaited<ReturnType<typeof getAnalyticsOverview>>>;
export type GetAnalyticsOverviewQueryError = ErrorType<unknown>;
/**
 * @summary Overall completion summary
 */
export declare function useGetAnalyticsOverview<TData = Awaited<ReturnType<typeof getAnalyticsOverview>>, TError = ErrorType<unknown>>(params?: GetAnalyticsOverviewParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsOverview>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetAnalyticsByCategoryUrl: (params?: GetAnalyticsByCategoryParams) => string;
/**
 * @summary Progress breakdown by category
 */
export declare const getAnalyticsByCategory: (params?: GetAnalyticsByCategoryParams, options?: RequestInit) => Promise<CategoryStats[]>;
export declare const getGetAnalyticsByCategoryQueryKey: (params?: GetAnalyticsByCategoryParams) => readonly ["/api/analytics/by-category", ...GetAnalyticsByCategoryParams[]];
export declare const getGetAnalyticsByCategoryQueryOptions: <TData = Awaited<ReturnType<typeof getAnalyticsByCategory>>, TError = ErrorType<unknown>>(params?: GetAnalyticsByCategoryParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByCategory>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByCategory>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetAnalyticsByCategoryQueryResult = NonNullable<Awaited<ReturnType<typeof getAnalyticsByCategory>>>;
export type GetAnalyticsByCategoryQueryError = ErrorType<unknown>;
/**
 * @summary Progress breakdown by category
 */
export declare function useGetAnalyticsByCategory<TData = Awaited<ReturnType<typeof getAnalyticsByCategory>>, TError = ErrorType<unknown>>(params?: GetAnalyticsByCategoryParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByCategory>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetAnalyticsByPhaseUrl: (params?: GetAnalyticsByPhaseParams) => string;
/**
 * @summary Progress breakdown by phase
 */
export declare const getAnalyticsByPhase: (params?: GetAnalyticsByPhaseParams, options?: RequestInit) => Promise<PhaseStats[]>;
export declare const getGetAnalyticsByPhaseQueryKey: (params?: GetAnalyticsByPhaseParams) => readonly ["/api/analytics/by-phase", ...GetAnalyticsByPhaseParams[]];
export declare const getGetAnalyticsByPhaseQueryOptions: <TData = Awaited<ReturnType<typeof getAnalyticsByPhase>>, TError = ErrorType<unknown>>(params?: GetAnalyticsByPhaseParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByPhase>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByPhase>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetAnalyticsByPhaseQueryResult = NonNullable<Awaited<ReturnType<typeof getAnalyticsByPhase>>>;
export type GetAnalyticsByPhaseQueryError = ErrorType<unknown>;
/**
 * @summary Progress breakdown by phase
 */
export declare function useGetAnalyticsByPhase<TData = Awaited<ReturnType<typeof getAnalyticsByPhase>>, TError = ErrorType<unknown>>(params?: GetAnalyticsByPhaseParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByPhase>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetAnalyticsByStatusUrl: (params?: GetAnalyticsByStatusParams) => string;
/**
 * @summary Feature count breakdown by status
 */
export declare const getAnalyticsByStatus: (params?: GetAnalyticsByStatusParams, options?: RequestInit) => Promise<StatusStats[]>;
export declare const getGetAnalyticsByStatusQueryKey: (params?: GetAnalyticsByStatusParams) => readonly ["/api/analytics/by-status", ...GetAnalyticsByStatusParams[]];
export declare const getGetAnalyticsByStatusQueryOptions: <TData = Awaited<ReturnType<typeof getAnalyticsByStatus>>, TError = ErrorType<unknown>>(params?: GetAnalyticsByStatusParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByStatus>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByStatus>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetAnalyticsByStatusQueryResult = NonNullable<Awaited<ReturnType<typeof getAnalyticsByStatus>>>;
export type GetAnalyticsByStatusQueryError = ErrorType<unknown>;
/**
 * @summary Feature count breakdown by status
 */
export declare function useGetAnalyticsByStatus<TData = Awaited<ReturnType<typeof getAnalyticsByStatus>>, TError = ErrorType<unknown>>(params?: GetAnalyticsByStatusParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByStatus>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getGetAnalyticsByTrackerUrl: () => string;
/**
 * Portfolio-wide status overview. Returns every product with each of its trackers and that tracker's aggregate requirement counts. Not scoped to a single tracker and not affected by the category/phase/status filters. Trackers with zero requirements are included.
 * @summary Cross-product breakdown of every product and its trackers
 */
export declare const getAnalyticsByTracker: (options?: RequestInit) => Promise<ProductTrackerStats[]>;
export declare const getGetAnalyticsByTrackerQueryKey: () => readonly ["/api/analytics/by-tracker"];
export declare const getGetAnalyticsByTrackerQueryOptions: <TData = Awaited<ReturnType<typeof getAnalyticsByTracker>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByTracker>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByTracker>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetAnalyticsByTrackerQueryResult = NonNullable<Awaited<ReturnType<typeof getAnalyticsByTracker>>>;
export type GetAnalyticsByTrackerQueryError = ErrorType<unknown>;
/**
 * @summary Cross-product breakdown of every product and its trackers
 */
export declare function useGetAnalyticsByTracker<TData = Awaited<ReturnType<typeof getAnalyticsByTracker>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getAnalyticsByTracker>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getListTeamMembersUrl: (params: ListTeamMembersParams) => string;
/**
 * @summary List all team members
 */
export declare const listTeamMembers: (params: ListTeamMembersParams, options?: RequestInit) => Promise<TeamMember[]>;
export declare const getListTeamMembersQueryKey: (params?: ListTeamMembersParams) => readonly ["/api/team-members", ...ListTeamMembersParams[]];
export declare const getListTeamMembersQueryOptions: <TData = Awaited<ReturnType<typeof listTeamMembers>>, TError = ErrorType<unknown>>(params: ListTeamMembersParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listTeamMembers>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listTeamMembers>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListTeamMembersQueryResult = NonNullable<Awaited<ReturnType<typeof listTeamMembers>>>;
export type ListTeamMembersQueryError = ErrorType<unknown>;
/**
 * @summary List all team members
 */
export declare function useListTeamMembers<TData = Awaited<ReturnType<typeof listTeamMembers>>, TError = ErrorType<unknown>>(params: ListTeamMembersParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listTeamMembers>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getCreateTeamMemberUrl: () => string;
/**
 * @summary Create a team member
 */
export declare const createTeamMember: (teamMemberInput: TeamMemberInput, options?: RequestInit) => Promise<TeamMember>;
export declare const getCreateTeamMemberMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createTeamMember>>, TError, {
        data: BodyType<TeamMemberInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createTeamMember>>, TError, {
    data: BodyType<TeamMemberInput>;
}, TContext>;
export type CreateTeamMemberMutationResult = NonNullable<Awaited<ReturnType<typeof createTeamMember>>>;
export type CreateTeamMemberMutationBody = BodyType<TeamMemberInput>;
export type CreateTeamMemberMutationError = ErrorType<unknown>;
/**
* @summary Create a team member
*/
export declare const useCreateTeamMember: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createTeamMember>>, TError, {
        data: BodyType<TeamMemberInput>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof createTeamMember>>, TError, {
    data: BodyType<TeamMemberInput>;
}, TContext>;
export declare const getGetTeamInsightsUrl: (params: GetTeamInsightsParams) => string;
/**
 * @summary Assignments grouped by team member, scoped by phase and category
 */
export declare const getTeamInsights: (params: GetTeamInsightsParams, options?: RequestInit) => Promise<TeamMemberInsight[]>;
export declare const getGetTeamInsightsQueryKey: (params?: GetTeamInsightsParams) => readonly ["/api/team-members/insights", ...GetTeamInsightsParams[]];
export declare const getGetTeamInsightsQueryOptions: <TData = Awaited<ReturnType<typeof getTeamInsights>>, TError = ErrorType<unknown>>(params: GetTeamInsightsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getTeamInsights>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getTeamInsights>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetTeamInsightsQueryResult = NonNullable<Awaited<ReturnType<typeof getTeamInsights>>>;
export type GetTeamInsightsQueryError = ErrorType<unknown>;
/**
 * @summary Assignments grouped by team member, scoped by phase and category
 */
export declare function useGetTeamInsights<TData = Awaited<ReturnType<typeof getTeamInsights>>, TError = ErrorType<unknown>>(params: GetTeamInsightsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getTeamInsights>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getUpdateTeamMemberUrl: (id: number, params: UpdateTeamMemberParams) => string;
/**
 * @summary Update a team member
 */
export declare const updateTeamMember: (id: number, teamMemberUpdate: TeamMemberUpdate, params: UpdateTeamMemberParams, options?: RequestInit) => Promise<TeamMember>;
export declare const getUpdateTeamMemberMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateTeamMember>>, TError, {
        id: number;
        data: BodyType<TeamMemberUpdate>;
        params: UpdateTeamMemberParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateTeamMember>>, TError, {
    id: number;
    data: BodyType<TeamMemberUpdate>;
    params: UpdateTeamMemberParams;
}, TContext>;
export type UpdateTeamMemberMutationResult = NonNullable<Awaited<ReturnType<typeof updateTeamMember>>>;
export type UpdateTeamMemberMutationBody = BodyType<TeamMemberUpdate>;
export type UpdateTeamMemberMutationError = ErrorType<void>;
/**
* @summary Update a team member
*/
export declare const useUpdateTeamMember: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateTeamMember>>, TError, {
        id: number;
        data: BodyType<TeamMemberUpdate>;
        params: UpdateTeamMemberParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateTeamMember>>, TError, {
    id: number;
    data: BodyType<TeamMemberUpdate>;
    params: UpdateTeamMemberParams;
}, TContext>;
export declare const getDeleteTeamMemberUrl: (id: number, params: DeleteTeamMemberParams) => string;
/**
 * @summary Delete a team member
 */
export declare const deleteTeamMember: (id: number, params: DeleteTeamMemberParams, options?: RequestInit) => Promise<void>;
export declare const getDeleteTeamMemberMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteTeamMember>>, TError, {
        id: number;
        params: DeleteTeamMemberParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteTeamMember>>, TError, {
    id: number;
    params: DeleteTeamMemberParams;
}, TContext>;
export type DeleteTeamMemberMutationResult = NonNullable<Awaited<ReturnType<typeof deleteTeamMember>>>;
export type DeleteTeamMemberMutationError = ErrorType<unknown>;
/**
* @summary Delete a team member
*/
export declare const useDeleteTeamMember: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteTeamMember>>, TError, {
        id: number;
        params: DeleteTeamMemberParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof deleteTeamMember>>, TError, {
    id: number;
    params: DeleteTeamMemberParams;
}, TContext>;
export declare const getLoginUrl: () => string;
/**
 * @summary Log in with username and password
 */
export declare const login: (loginRequest: LoginRequest, options?: RequestInit) => Promise<CurrentUser>;
export declare const getLoginMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof login>>, TError, {
        data: BodyType<LoginRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof login>>, TError, {
    data: BodyType<LoginRequest>;
}, TContext>;
export type LoginMutationResult = NonNullable<Awaited<ReturnType<typeof login>>>;
export type LoginMutationBody = BodyType<LoginRequest>;
export type LoginMutationError = ErrorType<void>;
/**
* @summary Log in with username and password
*/
export declare const useLogin: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof login>>, TError, {
        data: BodyType<LoginRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof login>>, TError, {
    data: BodyType<LoginRequest>;
}, TContext>;
export declare const getLogoutUrl: () => string;
/**
 * @summary Log out the current session
 */
export declare const logout: (options?: RequestInit) => Promise<void>;
export declare const getLogoutMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
export type LogoutMutationResult = NonNullable<Awaited<ReturnType<typeof logout>>>;
export type LogoutMutationError = ErrorType<unknown>;
/**
* @summary Log out the current session
*/
export declare const useLogout: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof logout>>, TError, void, TContext>;
export declare const getGetCurrentUserUrl: () => string;
/**
 * @summary Get the currently authenticated user
 */
export declare const getCurrentUser: (options?: RequestInit) => Promise<CurrentUser>;
export declare const getGetCurrentUserQueryKey: () => readonly ["/api/auth/me"];
export declare const getGetCurrentUserQueryOptions: <TData = Awaited<ReturnType<typeof getCurrentUser>>, TError = ErrorType<void>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getCurrentUser>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getCurrentUser>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetCurrentUserQueryResult = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
export type GetCurrentUserQueryError = ErrorType<void>;
/**
 * @summary Get the currently authenticated user
 */
export declare function useGetCurrentUser<TData = Awaited<ReturnType<typeof getCurrentUser>>, TError = ErrorType<void>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getCurrentUser>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getChangePasswordUrl: () => string;
/**
 * @summary Change the current user's password
 */
export declare const changePassword: (changePasswordRequest: ChangePasswordRequest, options?: RequestInit) => Promise<CurrentUser>;
export declare const getChangePasswordMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof changePassword>>, TError, {
        data: BodyType<ChangePasswordRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof changePassword>>, TError, {
    data: BodyType<ChangePasswordRequest>;
}, TContext>;
export type ChangePasswordMutationResult = NonNullable<Awaited<ReturnType<typeof changePassword>>>;
export type ChangePasswordMutationBody = BodyType<ChangePasswordRequest>;
export type ChangePasswordMutationError = ErrorType<void>;
/**
* @summary Change the current user's password
*/
export declare const useChangePassword: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof changePassword>>, TError, {
        data: BodyType<ChangePasswordRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof changePassword>>, TError, {
    data: BodyType<ChangePasswordRequest>;
}, TContext>;
export declare const getListUsersUrl: () => string;
/**
 * @summary List all users (superadmin only)
 */
export declare const listUsers: (options?: RequestInit) => Promise<User[]>;
export declare const getListUsersQueryKey: () => readonly ["/api/admin/users"];
export declare const getListUsersQueryOptions: <TData = Awaited<ReturnType<typeof listUsers>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listUsers>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listUsers>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListUsersQueryResult = NonNullable<Awaited<ReturnType<typeof listUsers>>>;
export type ListUsersQueryError = ErrorType<unknown>;
/**
 * @summary List all users (superadmin only)
 */
export declare function useListUsers<TData = Awaited<ReturnType<typeof listUsers>>, TError = ErrorType<unknown>>(options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listUsers>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getCreateUserUrl: () => string;
/**
 * @summary Create a user (superadmin only)
 */
export declare const createUser: (createUserRequest: CreateUserRequest, options?: RequestInit) => Promise<User>;
export declare const getCreateUserMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createUser>>, TError, {
        data: BodyType<CreateUserRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createUser>>, TError, {
    data: BodyType<CreateUserRequest>;
}, TContext>;
export type CreateUserMutationResult = NonNullable<Awaited<ReturnType<typeof createUser>>>;
export type CreateUserMutationBody = BodyType<CreateUserRequest>;
export type CreateUserMutationError = ErrorType<void>;
/**
* @summary Create a user (superadmin only)
*/
export declare const useCreateUser: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createUser>>, TError, {
        data: BodyType<CreateUserRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof createUser>>, TError, {
    data: BodyType<CreateUserRequest>;
}, TContext>;
export declare const getUpdateUserUrl: (id: number) => string;
/**
 * @summary Update a user (superadmin only)
 */
export declare const updateUser: (id: number, updateUserRequest: UpdateUserRequest, options?: RequestInit) => Promise<User>;
export declare const getUpdateUserMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateUser>>, TError, {
        id: number;
        data: BodyType<UpdateUserRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateUser>>, TError, {
    id: number;
    data: BodyType<UpdateUserRequest>;
}, TContext>;
export type UpdateUserMutationResult = NonNullable<Awaited<ReturnType<typeof updateUser>>>;
export type UpdateUserMutationBody = BodyType<UpdateUserRequest>;
export type UpdateUserMutationError = ErrorType<void>;
/**
* @summary Update a user (superadmin only)
*/
export declare const useUpdateUser: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateUser>>, TError, {
        id: number;
        data: BodyType<UpdateUserRequest>;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof updateUser>>, TError, {
    id: number;
    data: BodyType<UpdateUserRequest>;
}, TContext>;
export declare const getDeleteUserUrl: (id: number) => string;
/**
 * @summary Delete a user (superadmin only)
 */
export declare const deleteUser: (id: number, options?: RequestInit) => Promise<void>;
export declare const getDeleteUserMutationOptions: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteUser>>, TError, {
        id: number;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteUser>>, TError, {
    id: number;
}, TContext>;
export type DeleteUserMutationResult = NonNullable<Awaited<ReturnType<typeof deleteUser>>>;
export type DeleteUserMutationError = ErrorType<unknown>;
/**
* @summary Delete a user (superadmin only)
*/
export declare const useDeleteUser: <TError = ErrorType<unknown>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteUser>>, TError, {
        id: number;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof deleteUser>>, TError, {
    id: number;
}, TContext>;
export declare const getPreviewImportUrl: (params: PreviewImportParams) => string;
/**
 * @summary Upload an .xlsx file (multipart/form-data field 'file') and get a proposed column mapping (superadmin only)
 */
export declare const previewImport: (params: PreviewImportParams, options?: RequestInit) => Promise<ImportPreview>;
export declare const getPreviewImportMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof previewImport>>, TError, {
        params: PreviewImportParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof previewImport>>, TError, {
    params: PreviewImportParams;
}, TContext>;
export type PreviewImportMutationResult = NonNullable<Awaited<ReturnType<typeof previewImport>>>;
export type PreviewImportMutationError = ErrorType<void>;
/**
* @summary Upload an .xlsx file (multipart/form-data field 'file') and get a proposed column mapping (superadmin only)
*/
export declare const usePreviewImport: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof previewImport>>, TError, {
        params: PreviewImportParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof previewImport>>, TError, {
    params: PreviewImportParams;
}, TContext>;
export declare const getCommitImportUrl: (jobId: number, params: CommitImportParams) => string;
/**
 * @summary Commit an import job with a confirmed column mapping (superadmin only)
 */
export declare const commitImport: (jobId: number, commitImportRequest: CommitImportRequest, params: CommitImportParams, options?: RequestInit) => Promise<ImportJob>;
export declare const getCommitImportMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof commitImport>>, TError, {
        jobId: number;
        data: BodyType<CommitImportRequest>;
        params: CommitImportParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof commitImport>>, TError, {
    jobId: number;
    data: BodyType<CommitImportRequest>;
    params: CommitImportParams;
}, TContext>;
export type CommitImportMutationResult = NonNullable<Awaited<ReturnType<typeof commitImport>>>;
export type CommitImportMutationBody = BodyType<CommitImportRequest>;
export type CommitImportMutationError = ErrorType<void>;
/**
* @summary Commit an import job with a confirmed column mapping (superadmin only)
*/
export declare const useCommitImport: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof commitImport>>, TError, {
        jobId: number;
        data: BodyType<CommitImportRequest>;
        params: CommitImportParams;
    }, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationResult<Awaited<ReturnType<typeof commitImport>>, TError, {
    jobId: number;
    data: BodyType<CommitImportRequest>;
    params: CommitImportParams;
}, TContext>;
export declare const getGetImportJobUrl: (jobId: number, params: GetImportJobParams) => string;
/**
 * @summary Get import job status and progress (superadmin only)
 */
export declare const getImportJob: (jobId: number, params: GetImportJobParams, options?: RequestInit) => Promise<ImportJob>;
export declare const getGetImportJobQueryKey: (jobId: number, params?: GetImportJobParams) => readonly [`/api/imports/${number}`, ...GetImportJobParams[]];
export declare const getGetImportJobQueryOptions: <TData = Awaited<ReturnType<typeof getImportJob>>, TError = ErrorType<void>>(jobId: number, params: GetImportJobParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getImportJob>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getImportJob>>, TError, TData> & {
    queryKey: QueryKey;
};
export type GetImportJobQueryResult = NonNullable<Awaited<ReturnType<typeof getImportJob>>>;
export type GetImportJobQueryError = ErrorType<void>;
/**
 * @summary Get import job status and progress (superadmin only)
 */
export declare function useGetImportJob<TData = Awaited<ReturnType<typeof getImportJob>>, TError = ErrorType<void>>(jobId: number, params: GetImportJobParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof getImportJob>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getListImportJobsUrl: (params: ListImportJobsParams) => string;
/**
 * @summary List import job history (superadmin only)
 */
export declare const listImportJobs: (params: ListImportJobsParams, options?: RequestInit) => Promise<ImportJob[]>;
export declare const getListImportJobsQueryKey: (params?: ListImportJobsParams) => readonly ["/api/imports", ...ListImportJobsParams[]];
export declare const getListImportJobsQueryOptions: <TData = Awaited<ReturnType<typeof listImportJobs>>, TError = ErrorType<unknown>>(params: ListImportJobsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listImportJobs>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listImportJobs>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ListImportJobsQueryResult = NonNullable<Awaited<ReturnType<typeof listImportJobs>>>;
export type ListImportJobsQueryError = ErrorType<unknown>;
/**
 * @summary List import job history (superadmin only)
 */
export declare function useListImportJobs<TData = Awaited<ReturnType<typeof listImportJobs>>, TError = ErrorType<unknown>>(params: ListImportJobsParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof listImportJobs>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export declare const getExportFeaturesUrl: (params?: ExportFeaturesParams) => string;
/**
 * @summary Export the full feature matrix as an .xlsx file (superadmin only)
 */
export declare const exportFeatures: (params?: ExportFeaturesParams, options?: RequestInit) => Promise<Blob>;
export declare const getExportFeaturesQueryKey: (params?: ExportFeaturesParams) => readonly ["/api/exports/features.xlsx", ...ExportFeaturesParams[]];
export declare const getExportFeaturesQueryOptions: <TData = Awaited<ReturnType<typeof exportFeatures>>, TError = ErrorType<unknown>>(params?: ExportFeaturesParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof exportFeatures>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof exportFeatures>>, TError, TData> & {
    queryKey: QueryKey;
};
export type ExportFeaturesQueryResult = NonNullable<Awaited<ReturnType<typeof exportFeatures>>>;
export type ExportFeaturesQueryError = ErrorType<unknown>;
/**
 * @summary Export the full feature matrix as an .xlsx file (superadmin only)
 */
export declare function useExportFeatures<TData = Awaited<ReturnType<typeof exportFeatures>>, TError = ErrorType<unknown>>(params?: ExportFeaturesParams, options?: {
    query?: UseQueryOptions<Awaited<ReturnType<typeof exportFeatures>>, TError, TData>;
    request?: SecondParameter<typeof customFetch>;
}): UseQueryResult<TData, TError> & {
    queryKey: QueryKey;
};
export {};
//# sourceMappingURL=api.d.ts.map