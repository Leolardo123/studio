// Contrato do timeline.json (gerado por tools/build.py a partir de scenes.json + words.json). Tempos em segundos.
export type Rect = [number, number, number, number];           // x, y, w, h normalizados (0..1, y de cima)
export type Move = "push" | "pull" | "pan-left" | "pan-right" | "tilt-up" | "tilt-down" | "orbit-left" | "orbit-right" | "drift" | "still";
export type TransType = "cut" | "push-in" | "pull-out" | "smoke" | "dark" | "flash" | "water" | "whip" | "spin" | "shatter" | "torn" | "film";
export type TextKind = "keyword" | "date" | "label" | "name" | "quote" | "number" | "chapter" | "caption" | "stamp";
export type Kind = "parallax" | "framed" | "document" | "card" | "chapter";

export interface TextItem {
  t: number; until: number; kind: TextKind; text: string; sub?: string;
  pos?: "center" | "top" | "bottom" | "left" | "right" | "top-left" | "bottom-left";
  color?: "accent" | "white" | "dark";
}
export interface Mark { t: number; rect: Rect; kind?: "highlight" | "circle" | "underline" }
export interface Scene {
  id: string; t0: number; t1: number; kind: Kind;
  img?: string;                     // public/img/<img>.jpg (camadas em public/layers/<img>/ se existirem)
  layers?: { files: string[]; depths: number[]; w: number; h: number; focus: [number, number] } | null;
  frame?: "filmstrip" | "tv" | "polaroid" | "plain";
  bg?: "paper" | "dark" | "accent" | string;   // "img:<nome>" = imagem borrada de fundo
  pattern?: string;                 // símbolo/texto ladrilhado no fundo de papel (ex.: "$", "★", "1929")
  cam: { move: Move; amount: number; focus?: [number, number]; roll?: number };
  text: TextItem[];
  marks?: Mark[];
  in?: { type: TransType; dur: number; rect?: Rect };     // como esta cena COMEÇA (espelho do out da anterior)
  out: { type: TransType; dur: number; rect?: Rect };     // como esta cena TERMINA
}
export interface Timeline {
  slug: string; fps: number; width: number; height: number; duration: number;
  look: "mono-red" | "sepia" | "color" | "mono";
  accent: string; grain: number; scenes: Scene[];
}
