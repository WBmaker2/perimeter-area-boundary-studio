import sharp from "sharp";
import { mkdirSync, readFileSync } from "node:fs";

// 승인된 벡터 소스를 WebP로 렌더링한다. 생성 모델을 쓰지 않는 자체 제작 자산이다.
const SOURCES = [
  {
    input: "scripts/assets-src/bright-grid-design-studio.svg",
    output: "src/assets/generated/bright-grid-design-studio.webp",
    width: 1200,
  },
];

mkdirSync("src/assets/generated", { recursive: true });

for (const source of SOURCES) {
  const svg = readFileSync(source.input);
  await sharp(svg, { density: 96 })
    .resize({ width: source.width })
    .webp({ quality: 82 })
    .toFile(source.output);
  console.log(`생성 완료: ${source.output}`);
}
