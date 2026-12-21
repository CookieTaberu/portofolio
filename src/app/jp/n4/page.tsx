import { LevelStudyWorkspace } from "@/components/jp/study/LevelStudyWorkspace";
import { n4Data } from "@/data/jlpt/n4";

export const metadata = {
  title: "JLPT N4 Stage",
};

export default function JpN4Page() {
  return <LevelStudyWorkspace data={n4Data} />;
}
