/** biome-ignore-all lint/performance/noImgElement: ImageResponse renders embedded image bytes, not browser elements. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

const assets = Promise.all([
  readFile(path.join(process.cwd(), "public/social/cosmos-plate.jpg")),
  readFile(path.join(process.cwd(), "public/social/cosmos-wordmark.png")),
  readFile(path.join(process.cwd(), "app/fonts/allo-social.ttf")),
]).then(([plate, mark, font]) => ({
  font,
  mark: `data:image/png;base64,${mark.toString("base64")}`,
  plate: `data:image/jpeg;base64,${plate.toString("base64")}`,
}));

export async function socialPrint(title: string) {
  const { font, mark, plate } = await assets;
  // Leave the surrounding objects outside the title's safe area.
  const fontSize = Math.max(41, Math.min(90, 125 - title.length * 1.6));

  return new ImageResponse(
    <div
      style={{
        color: "#211720",
        display: "flex",
        fontFamily: "Allo",
        fontWeight: 600,
        height: 630,
        position: "relative",
        width: 1200,
      }}
    >
      <img
        alt=""
        height={630}
        src={plate}
        style={{ position: "absolute" }}
        width={1200}
      />
      <div
        style={{
          alignItems: "center",
          display: "flex",
          flexDirection: "column",
          gap: 29,
          justifyContent: "center",
          left: 260,
          minHeight: 296,
          position: "absolute",
          textAlign: "center",
          top: 164,
          width: 680,
        }}
      >
        <img alt="" height={41.35} src={mark} width={210} />
        <div
          style={{
            display: "flex",
            fontSize,
            letterSpacing: fontSize * -0.02,
            lineHeight: 1.05,
            maxWidth: 635,
            overflowWrap: "break-word",
          }}
        >
          {title}
        </div>
      </div>
    </div>,
    {
      fonts: [{ data: font, name: "Allo", weight: 600 }],
      height: 630,
      width: 1200,
    },
  );
}
