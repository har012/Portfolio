import { getImage } from "astro:assets";
import original from "../assets/Portrait_hrn.png";
// import foreground from "../assets/Portrait_hrn.png";
import foreground from "../assets/Portrait_hrn_nobg.png";
// import original from "../assets/Portrait_hrn_nobg.png";
export { original as portrait };
export { foreground as introPortrait };
export const posterSizes = "min(104vw, calc((98vh - min(18.5vw, 8.5vh)) / 1.5), 1050px)";
export const posterImages = () =>
  Promise.all(
    [320, 480, 560, 680, 820, 1024].map(async (width) => ({
      width,
      src: (
        await getImage({ src: foreground, width, format: "avif", quality: 60 })
      ).src,
    })),
  );
export const posterSet = (images: { width: number; src: string }[]) =>
  images.map((i) => i.src + " " + i.width + "w").join(", ");

// Keep the fine dot texture while limiting downloads on high-density phones.
export const mobilePosterSet = (images: { width: number; src: string }[]) =>
  posterSet(images.filter(image => image.width <= 560));
