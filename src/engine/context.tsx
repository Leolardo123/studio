import React from "react";

export type StyleSpec = any;
export const StyleCtx = React.createContext<StyleSpec>({ material: "flat", palette: {}, grade: {} });
/** Paleta ativa (cenário + estilo) para resolver $tokens de props. */
export const PaletteCtx = React.createContext<Record<string, string>>({});

export const FrameCtx = React.createContext(0);
