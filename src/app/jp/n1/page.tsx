import { ComingSoonLevelView } from "@/components/jp/study/ComingSoonLevelView";
import { getLevelMeta } from "@/data/jlpt/registry";

export const metadata = {
  title: "JLPT N1 Roadmap",
};

export default function JpN1Page() {
  return <ComingSoonLevelView meta={getLevelMeta("n1")} />;
}
