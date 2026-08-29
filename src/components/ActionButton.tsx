import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: "primary" | "secondary" | "ghost";
  /** 계획서상 두 필수 행동(넓이·둘레 계산, 조건 확인)에만 참으로 쓴다. */
  readonly emphasis?: boolean;
  readonly children: ReactNode;
}

export function ActionButton({
  variant = "secondary",
  emphasis = false,
  className,
  children,
  ...rest
}: ActionButtonProps) {
  const classes = [
    "action-button",
    `action-button--${variant}`,
    emphasis ? "gi-pulse" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button type="button" className={classes} {...rest}>
      {emphasis ? (
        <>
          <span className="required-badge" aria-hidden="true">
            필수
          </span>
          <span className="visually-hidden">필수 행동: </span>
        </>
      ) : null}
      <span className="action-button__label">{children}</span>
    </button>
  );
}
