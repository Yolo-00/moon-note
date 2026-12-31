/** 每条记录都有的字段，见 docs/04-data.md */
export interface RecordBase {
  id: string
  kind: string
  createdAt: number
  updatedAt: number
  deletedAt?: number
}

export interface RecordKind<Fields> {
  kind: string
  name: string
  /** 校验外部数据：只取认识的字段，不合格返回 undefined */
  parse: (raw: unknown) => Fields | undefined
}

export const defineRecordKind = <Fields>(kind: RecordKind<Fields>): RecordKind<Fields> => kind
