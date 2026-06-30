import { ReactNode } from "react";

interface Props {
  children: ReactNode;
}

export function AuthCard({ children }: Props) {
  return (
    <div className="mx-auto mt-16 w-full max-w-lg rounded-[40px] bg-white p-10 shadow-xl">
      {children}
    </div>
  );
}
