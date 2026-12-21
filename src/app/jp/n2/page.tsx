import { ComingSoonLevelView } from "@/components/jp/study/ComingSoonLevelView";
import { getLevelMeta } from "@/data/jlpt/registry";

export const metadata = {
  title: "JLPT N2 Roadmap",
};

export default function JpN2Page() {
  return <ComingSoonLevelView meta={getLevelMeta("n2")} />;
}
