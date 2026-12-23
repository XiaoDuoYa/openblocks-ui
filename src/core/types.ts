export type Choice = number | boolean
export type Choices = Record<string, Choice>
export type Tree = string | null | ElementNode | Tree[]
export interface ElementNode {
  tag: string
  attrs: Record<string, unknown>
  key: string
  events: Record<string, string>
  children: Tree[]
}
export interface View {
  id: string
  tree?: Tree
  error?: string
  /** The last valid region remains interactive after a rejected continuation. */
  warning?: string
  pending?: boolean
}
export interface Interaction {
  handler: string
  payload: Record<string, unknown>
  continuous?: boolean
}
export type BlockInput = { id: string; code: string; pending?: boolean; error?: string }
export type Command = { type: 'input'; event: Interaction } | { type: 'render'; blocks: BlockInput[] }
export type RuntimeOptions = {
  locale?: string
  reducedMotion?: boolean
  initialState?: Choices
  components?: Record<string, string>
}
export type Update = { views: View[]; choices?: Choices; fatal?: string }
export type Request = { seq: number; command: Command; options?: RuntimeOptions }
export type Reply = { seq: number; result: Update }
export interface Transport {
  send(request: Request): void
  listen(receive: (reply: Reply) => void, fail: () => void): void
  close(): void
}
export type SessionOptions = RuntimeOptions & {
  onUpdate: (update: Update) => void
  transport?: () => Transport
  workerURL?: string
}
