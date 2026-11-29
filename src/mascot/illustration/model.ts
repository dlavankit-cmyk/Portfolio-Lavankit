export type Character = 'peter' | 'spider';
export type Paint = 'ink' | 'paper' | 'solid' | 'white' | 'black' | 'red' | 'blue' | 'thread';
export type Bone = [parent: string | null, x: number, y: number];
export type Mark = [kind: 'area' | 'line', color: Paint, width: number, path: string];
export interface Part {
  bone: string;
  fill: Paint;
  shape: string;
  marks?: Mark[];
}
export interface Illustration {
  view: [number, number, number, number];
  reference: [number, number];
  line: number;
  bones: Record<string, Bone>;
  layers: Part[][];
}
export type Angles = Partial<Record<string, number>>;
