import { getImage } from "astro:assets";
import original from "../assets/Portrait_hrn.png";
// import original from "../assets/Portrait_hrn_nobg.png";
export { original as portrait };
export const posterSizes = "min(108vw, 67vh, 920px)";
export const posterImages = () =>
  Promise.all(
    [320, 480, 560, 680, 820, 1024].map(async (width) => ({
      width,
      src: (
        await getImage({ src: original, width, format: "avif", quality: 84 })
      ).src,
    })),
  );
export const posterSet = (images: { width: number; src: string }[]) =>
  images.map((i) => i.src + " " + i.width + "w").join(", ");
