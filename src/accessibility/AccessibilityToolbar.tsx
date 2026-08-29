import { useEffect, useState } from "react";

/** 글자 크기와 움직임 강도를 학생이 직접 조절하는 도구 모음이다. */
export function AccessibilityToolbar() {
  const [bigText, setBigText] = useState(false);
  const [calmMotion, setCalmMotion] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("a11y-big-text", bigText);
    return () => document.documentElement.classList.remove("a11y-big-text");
  }, [bigText]);

  useEffect(() => {
    document.documentElement.classList.toggle("a11y-calm-motion", calmMotion);
    return () => document.documentElement.classList.remove("a11y-calm-motion");
  }, [calmMotion]);

  return (
    <div className="accessibility-toolbar" role="group" aria-label="화면 도우미">
      <button type="button" aria-pressed={bigText} onClick={() => setBigText((value) => !value)}>
        글자 크게
      </button>
      <button
        type="button"
        aria-pressed={calmMotion}
        onClick={() => setCalmMotion((value) => !value)}
      >
        효과 줄이기
      </button>
    </div>
  );
}
