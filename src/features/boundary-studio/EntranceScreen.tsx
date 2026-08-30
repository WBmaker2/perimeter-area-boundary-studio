import type { RefObject } from "react";
import { MISSIONS } from "../../content/missions";
import { ActionButton } from "../../components/ActionButton";
import heroImage from "../../assets/generated/bright-grid-design-studio.webp";

interface EntranceScreenProps {
  readonly onStart: () => void;
  readonly mainHeadingRef?: RefObject<HTMLHeadingElement | null>;
}

export function EntranceScreen({ onStart, mainHeadingRef }: EntranceScreenProps) {
  return (
    <section className="entrance" aria-labelledby="entrance-heading">
      <div className="entrance__hero-copy">
        <p className="entrance__eyebrow">단위 격자로 직접 설계하는 수학 미션</p>
        <h1 id="entrance-heading" ref={mainHeadingRef} tabIndex={-1}>
          둘레·넓이{" "}<br className="entrance__desktop-break" />경계 설계소
        </h1>
        <p className="entrance__lead">
          채운 칸을 세어 <strong>넓이</strong>를 구하고, 바깥 변을 따라가 <strong>둘레</strong>를
          구해요. 같은 넓이에서 둘레가, 같은 둘레에서 넓이가 어떻게 달라지는지 직접 설계해 봐요.
        </p>
        <div className="entrance__quick-facts" aria-label="활동 한눈에 보기">
          <div>
            <strong>6개</strong>
            <span>고정 미션</span>
          </div>
          <div>
            <strong>20분+</strong>
            <span>예상 시간</span>
          </div>
          <div>
            <strong>로컬</strong>
            <span>이 탭에서만 진행</span>
          </div>
        </div>
        <ActionButton variant="primary" className="entrance__start" onClick={onStart}>
          활동 시작하기
        </ActionButton>
      </div>

      <div className="entrance__visual" aria-label="단위 격자 설계 미리 보기">
        <div className="entrance__visual-bar">
          <span>boundary studio</span>
          <span>unit grid / 6 × 6</span>
        </div>
        <img
          src={heroImage}
          alt=""
          aria-hidden="true"
          className="entrance__hero"
          width="1200"
          height="675"
        />
        <p className="entrance__visual-caption">채운 칸은 넓이, 굵은 선은 둘레예요.</p>
      </div>

      <div className="entrance__below">
        <section aria-labelledby="entrance-goals" className="entrance__block">
          <h2 id="entrance-goals">오늘의 목표</h2>
          <ul>
            <li>단위 정사각형 칸 수로 넓이를 계산해요.</li>
            <li>바깥쪽 단위 변의 수로 둘레를 계산해요.</li>
            <li>같은 넓이·다른 둘레와 같은 둘레·다른 넓이 도형을 만들어 비교해요.</li>
            <li>안쪽에 닿은 변은 둘레에 두 번 세지 않아요.</li>
          </ul>
        </section>

        <section aria-labelledby="entrance-missions" className="entrance__block">
          <h2 id="entrance-missions">미션 6개</h2>
          <ol className="entrance__missions">
            {MISSIONS.map((mission) => (
              <li key={mission.id}>
                <strong>{mission.title}</strong>
                <span> — {mission.scene}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="entrance-info" className="entrance__block entrance__info-block">
          <h2 id="entrance-info">활동 정보</h2>
          <dl className="entrance__info">
            <div>
              <dt>예상 시간</dt>
              <dd>20~30분</dd>
            </div>
            <div>
              <dt>저장</dt>
              <dd>답을 저장하지 않아요. 새로고침하면 응답이 사라져요.</dd>
            </div>
            <div>
              <dt>조작</dt>
              <dd>마우스·터치·키보드로 똑같이 할 수 있어요.</dd>
            </div>
          </dl>
        </section>
      </div>
    </section>
  );
}
