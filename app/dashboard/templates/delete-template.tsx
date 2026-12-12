"use client";

import { ConfirmButton } from "@/components/confirm-button";
import { deleteTemplate } from "./actions";

export function DeleteTemplate({ id, name }: { id: string; name: string }) {
  return (
    <ConfirmButton
      label="Delete"
      fullLabel={`Delete ${name}`}
      question={`Delete ${name}?`}
      consequence="This can't be undone."
      action={() => deleteTemplate(id)}
    />
  );
}
