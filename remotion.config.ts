import { Config } from "@remotion/cli/config";
// Linux sem GPU: "angle" (padrão) ou "swangle" (rasterização por software). Troque via REMOTION_GL.
Config.setChromiumOpenGlRenderer((process.env.REMOTION_GL as any) || "angle");
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
