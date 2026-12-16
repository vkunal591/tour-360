export interface PrismaDelegate<TRecord = any> {
  findUnique(args: any): Promise<TRecord | null>;
  findFirst?(args: any): Promise<TRecord | null>;
  findMany(args?: any): Promise<TRecord[]>;
  create(args: any): Promise<TRecord>;
  update(args: any): Promise<TRecord>;
  delete?(args: any): Promise<TRecord>;
  count?(args?: any): Promise<number>;
}
