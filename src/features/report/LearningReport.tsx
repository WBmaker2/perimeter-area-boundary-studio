import type { RefObject } from "react";
import type { SessionState } from "../../app/sessionReducer";
import { MISSIONS } from "../../content/missions";
import { ActionButton } from "../../components/ActionButton";
import { buildMissionReport } from "./reportModel";
import "./print.css";

interface LearningReportProps {
  readonly state: SessionState;
  readonly mainHeadingRef: RefObject<HTMLHeadingElement | null>;
  readonly onRestart: () => void;
}

export function LearningReport({ state, mainHeadingRef, onRestart }: LearningReportProps) {
  return (
    <section aria-labelledby="report-heading" className="report">
      <h1 id="report-heading" ref={mainHeadingRef} tabIndex={-1}>
        설계 기록
      </h1>
      <p>
        여섯 미션을 모두 마쳤어요. 최초 판단과 사용한 근거, 수정 결과를 미션별로 모아 보여 줘요.
        점수나 순위는 없어요.
      </p>
      <p role="note">
        새로고침하면 이 기록이 사라져요. 남겨 두고 싶으면 인쇄해 주세요.
      </p>

      {MISSIONS.map((mission, missionIndex) => {
        const report = buildMissionReport(mission, state.missions[missionIndex]?.steps);
        return (
          <article key={mission.id} className="report-section">
            <h2>
              {missionIndex + 1}. {report.title}
            </h2>
            <div className="report-table-wrap">
            <table className="report-table">
              <caption className="visually-hidden">{report.title} 단계별 기록</caption>
              <thead>
                <tr>
                  <th scope="col">단계</th>
                  <th scope="col">기록</th>
                  <th scope="col">판단</th>
                  <th scope="col">사용한 근거</th>
                </tr>
              </thead>
              <tbody>
                {report.steps.map((step) => (
                  <tr key={step.stepLabel}>
                    <th scope="row">{step.stepLabel}</th>
                    <td>
                      {step.summary.length > 0 ? (
                        <ul>
                          {step.summary.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                    <td>{step.judgmentText}</td>
                    <td>
                      {step.evidenceLabels.length > 0 ? (
                        <ul>
                          {step.evidenceLabels.map((label, index) => (
                            <li key={label}>
                              {label}
                              {step.evidenceSound[index] ? (
                                <em className="report__sound"> (옳은 근거)</em>
                              ) : (
                                <em className="report__unsound"> (다시 생각해 볼 근거)</em>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            {report.shapes.length > 0 ? (
              <div className="report-shapes">
                {report.shapes.map((shape) => (
                  <p key={`${report.title}-${shape.label}`}>
                    <strong>{shape.label}</strong>: {shape.coordinates} — 넓이 {shape.area}칸, 둘레{" "}
                    {shape.perimeter}개
                  </p>
                ))}
              </div>
            ) : null}
          </article>
        );
      })}

      <div className="report__actions no-print">
        <ActionButton variant="primary" onClick={() => window.print()}>
          인쇄하기
        </ActionButton>
        <ActionButton variant="secondary" onClick={onRestart}>
          처음부터 다시 하기
        </ActionButton>
      </div>
    </section>
  );
}
