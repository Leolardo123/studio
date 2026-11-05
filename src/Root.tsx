import React from "react";
import { Composition } from "remotion";
import data from "./generated/data.json";
import { Episode } from "./engine/episode";
import { Preview } from "./engine/preview";
import { Thumb } from "./engine/thumb";
import { LookPreview } from "./explainer/episode";
import { ExplainerThumb } from "./explainer/thumb";

export const Root: React.FC = () => {
  const eps = Object.entries((data as any).episodes).filter(([, e]: any) => e.timeline);
  const thumbs = Object.entries((data as any).episodes).filter(([, e]: any) => e.episode?.thumbnail);
  const firstScenario = Object.keys((data as any).bible.scenarios)[0] ?? "";
  const firstStyle = Object.keys((data as any).bible.styles)[0] ?? "";
  return (
    <>
      {eps.map(([slug, e]: any) => (
        <Composition key={slug} id={slug} component={Episode as any} defaultProps={{ slug }}
          durationInFrames={e.timeline.durationInFrames} fps={e.timeline.fps} width={e.timeline.width} height={e.timeline.height} />
      ))}
      {thumbs.map(([slug, te]: any) => (
        <React.Fragment key={"th" + slug}>
          <Composition id={`${slug}-thumb`} component={(te.episode.engine === "explainer" ? ExplainerThumb : Thumb) as any} defaultProps={{ slug }} durationInFrames={1} fps={30} width={1080} height={1920} />
          <Composition id={`${slug}-thumb-16x9`} component={(te.episode.engine === "explainer" ? ExplainerThumb : Thumb) as any} defaultProps={{ slug, landscape: true }} durationInFrames={1} fps={30} width={1280} height={720} />
        </React.Fragment>
      ))}
      <Composition id="LookPreview" component={LookPreview as any} durationInFrames={90} fps={30} width={1080} height={1920}
        defaultProps={{ look: Object.keys((data as any).bible.looks ?? {})[0] ?? "" }} />
      <Composition id="Preview" component={Preview as any} durationInFrames={90} fps={30} width={1080} height={1920}
        defaultProps={{ scenario: firstScenario, style: firstStyle, chars: Object.keys((data as any).bible.characters).slice(0, 2) }} />
    </>
  );
};
