export type ModuleLoader = (id: string) => string | undefined
export type Resolver = (specifier: string, importer: string) => string | null | undefined

export interface ResolverOptions {
  packages?: boolean
}

export declare const modules: ModuleLoader

export declare const resolve: Resolver

export declare function resolver (options?: ResolverOptions): Resolver
