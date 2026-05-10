import type { TestBlock } from "../data/testData";

const labels = [
  "1 — совсем не согласен / не согласна",
  "2 — скорее не согласен / не согласна",
  "3 — не уверен / не уверена",
  "4 — скорее согласен / согласна",
  "5 — полностью согласен / согласна",
];

type Props = {
  block: TestBlock;
  answers: Record<number, number>;
  onAnswer: (questionId: number, value: number) => void;
};

export const QuestionBlock = ({ block, answers, onAnswer }: Props) => (
  <div className="question-block">
    <h2>
      {block.emoji} {block.title}
    </h2>
    <p className="muted">{block.description}</p>

    {block.questions.map((question) => (
      <div key={question.id} className="question-card">
        <p className="question-title">{question.text}</p>
        <div className="scale-grid">
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="scale-item">
              <input
                type="radio"
                name={`q-${question.id}`}
                checked={answers[question.id] === value}
                onChange={() => onAnswer(question.id, value)}
              />
              <span>{value}</span>
            </label>
          ))}
        </div>
        <p className="hint">{labels[(answers[question.id] ?? 3) - 1]}</p>
      </div>
    ))}
  </div>
);
