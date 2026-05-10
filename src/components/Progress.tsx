type Props = {
  current: number;
  total: number;
};

export const Progress = ({ current, total }: Props) => {
  const percentage = Math.max(0, Math.min(100, (current / total) * 100));
  return (
    <div className="progress-wrap">
      <div className="progress-header">
        <span>
          Блок {current} из {total}
        </span>
        <span>{Math.round(percentage)}%</span>
      </div>
      <div className="progress-line">
        <div className="progress-fill" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
};
