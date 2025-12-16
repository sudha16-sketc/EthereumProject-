// scoreManager.js
export const getTotalScore = () => {
  return parseInt(localStorage.getItem("totalScore") || "0", 10);
};

export const addScore = (score) => {
  const current = getTotalScore();
  const updated = current + score;
  localStorage.setItem("totalScore", updated);

  // Notify listeners about the update
  window.dispatchEvent(new CustomEvent("scoreUpdated", { detail: updated }));

  return updated;
};

export const resetScore = () => {
  localStorage.setItem("totalScore", "0");

  // Notify listeners that score has been reset
  window.dispatchEvent(new CustomEvent("scoreUpdated", { detail: 0 }));
};
