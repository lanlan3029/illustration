import React from "react";
import {Composition} from "remotion";
import {Film} from "./Film";
export const Root=()=> <Composition id="AIPlus" component={Film} durationInFrames={900} fps={30} width={720} height={960}/>;
