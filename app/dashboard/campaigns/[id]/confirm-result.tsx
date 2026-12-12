"use client";

import { ConfirmButton } from "@/components/confirm-button";
import { pretendResult } from "../actions";

export function ConfirmResult(props: { campaign: string; email: string; result: "bounced" | "complained" }) {
  const label = props.result === "bounced" ? "Pretend it bounced" : "Pretend it was marked as spam";
  return (
    <ConfirmButton
      label={label}
      fullLabel={`${label}: ${props.email}`}
      question={`${label}?`}
      consequence={`${props.email} will go on your do-not-email list for good, as it would with a real email.`}
      action={() => pretendResult(props)}
    />
  );
}
