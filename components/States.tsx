export function Loading({ text }: { text: string }) {
  return (
    <div className="state" role="status">
      <div className="spin" />
      <p>{text}</p>
    </div>
  );
}

export function ErrorBox({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="state e" role="alert">
      <p>{text}</p>
      <button className="ghost" type="button" onClick={onRetry}>
        다시 시도
      </button>
    </div>
  );
}

export function Empty({ onEdit }: { onEdit: () => void }) {
  return (
    <div className="state">
      <p>조건에 맞는 거래가 없습니다. 예산이나 지역을 넓혀 보세요</p>
      <button className="ghost" type="button" onClick={onEdit}>
        조건 수정
      </button>
    </div>
  );
}
