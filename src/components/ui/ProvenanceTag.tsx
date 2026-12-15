"use client";

import { CheckCircle2, ShieldCheck, Sparkles, UserCheck, AlertTriangle } from "lucide-react";
import { DataProvenance, QuestionValidationStatus } from "@/types/domain";

export function ProvenanceTag({ provenance }: { provenance: DataProvenance }) {
  if (provenance === "official") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <ShieldCheck className="h-3 w-3" />
        Oficial
      </span>
    );
  }
  if (provenance === "user_reviewed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-600/20">
        <UserCheck className="h-3 w-3" />
        Revisado
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
      <Sparkles className="h-3 w-3" />
      Gerado por IA
    </span>
  );
}

export function ValidationStatusTag({ status }: { status: QuestionValidationStatus }) {
  switch (status) {
    case "validated":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
          <CheckCircle2 className="h-3 w-3" />
          Gabarito Validado
        </span>
      );
    case "key_changed":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/25">
          <AlertTriangle className="h-3 w-3" />
          Gabarito Alterado
        </span>
      );
    case "annulled":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
          <AlertTriangle className="h-3 w-3" />
          Anulada
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-300">
          Em Revisão
        </span>
      );
  }
}
