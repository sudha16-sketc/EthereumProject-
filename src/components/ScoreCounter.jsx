import { useEffect, useState } from "react";
import { getTotalScore } from "../utils/scoreManager";

export default function ScoreCounter() {
  const [totalScore, setTotalScore] = useState(0);

  useEffect(() => {
    setTotalScore(getTotalScore());
  }, []);

  return (
    <div className="p-4 w-full">
      <h2 className="text-black font-black text-2xl mt-4 ml-25">Total Score</h2>
      <p className="text-black font-black text-2xl mt-4 ml-25">{totalScore}</p>
    </div>
  );
}
