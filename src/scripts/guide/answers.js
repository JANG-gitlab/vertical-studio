const plain = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function matches(asked, stem) {
  const edge = stem.length <= 3 ? " " : "";
  return ` ${asked} `.includes(` ${stem}${edge}`);
}

export function findAnswer(question, answers) {
  const asked = plain(question);
  let best;
  let highest = 0;
  answers.forEach((answer) => {
    const score = answer.words
      .filter((stem) => matches(asked, stem))
      .reduce((sum, stem) => sum + stem.length * (answer.first ? 2 : 1), 0);
    if (score > highest) {
      highest = score;
      best = answer;
    }
  });
  return best;
}
