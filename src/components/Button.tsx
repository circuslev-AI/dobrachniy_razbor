import type { ButtonHTMLAttributes, PropsWithChildren } from "react";

type Props = PropsWithChildren<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary";
    fullWidth?: boolean;
  }
>;

export const Button = ({
  children,
  variant = "primary",
  fullWidth = true,
  className = "",
  ...rest
}: Props) => (
  <button
    className={`btn btn-${variant} ${fullWidth ? "btn-full" : ""} ${className}`.trim()}
    {...rest}
  >
    {children}
  </button>
);
