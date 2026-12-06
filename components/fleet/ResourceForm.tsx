"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { fmtNum } from "@/lib/format";
import { RESOURCES, VEHICLE_TYPES, validate, type Errors, type FieldDef, type ResourceKey } from "@/lib/schema";
import { notify } from "./Toaster";
import { Field, buttonClass, card, inputClass, primaryButtonClass } from "./primitives";

type Opts = {
  vehicles: { id: number; plate: string; type: string; make: string; model: string; payloadKg: number }[];
  drivers: { id: number; name: string; adr: string }[];
};
type Props = { resource: ResourceKey; mode: "create" | "edit"; id?: number; initial?: Record<string, string | number | null> };

// One form component for every resource: fields, groups and rules all come from lib/schema.ts.
export default function ResourceForm({ resource, mode, id, initial }: Props) {
  const res = RESOURCES[resource];
  const router = useRouter();
  const fields = res.fields.filter((f) => !(mode === "create" && f.editOnly));
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(res.fields.map((f) => [f.name, String(initial?.[f.name] ?? f.default ?? "")])),
  );
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [opts, setOpts] = useState<Opts | null>(null);
  const needsOptions = res.fields.some((f) => f.kind === "ref");

  useEffect(() => {
    if (needsOptions) fetch("/api/options").then((r) => r.json()).then(setOpts).catch(() => setOpts({ vehicles: [], drivers: [] }));
  }, [needsOptions]);

  const check = validate(res, values);
  const clientErrors: Errors = check.ok ? {} : check.errors;
  const errorFor = (name: string) => (touched[name] ? clientErrors[name] : undefined) ?? serverErrors[name];

  const set = (name: string, value: string) => {
    setValues((p) => ({ ...p, [name]: value }));
    setServerErrors((p) => ({ ...p, [name]: "" }));
    setState("idle");
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setServerErrors({});
    setTouched(Object.fromEntries(fields.map((f) => [f.name, true])));
    if (Object.keys(clientErrors).length > 0) return; // invalid data is never sent

    setState("saving");
    try {
      const r = await fetch(mode === "edit" ? `/api/${resource}/${id}` : `/api/${resource}`, {
        method: mode === "edit" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) {
        setServerErrors(body.errors ?? {});
        setFormError(body.error ?? "Nie udało się zapisać. Spróbuj ponownie.");
        setState("idle");
        return;
      }
      setState("saved");
      notify(mode === "edit" ? "Zapisano zmiany" : "Zapisano");
      router.push(`/${res.slug}/${body.id}`);
      router.refresh();
    } catch {
      setFormError("Brak połączenia z serwerem. Dane nie zostały zapisane.");
      setState("idle");
    }
  }

  const busy = state === "saving";
  const weight = Number(values.weightKg) || 0;

  function control(f: FieldDef) {
    const common = {
      id: `f-${f.name}`,
      disabled: busy,
      value: values[f.name] ?? "",
      "aria-invalid": errorFor(f.name) ? (true as const) : undefined,
      onBlur: () => setTouched((t) => ({ ...t, [f.name]: true })),
    };
    const cls = inputClass;
    const change = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(f.name, e.target.value);

    if (f.kind === "select")
      return (
        <select {...common} onChange={change} className={cls}>
          {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    if (f.kind === "textarea") return <textarea {...common} onChange={change} rows={3} className={cls} />;
    if (f.kind === "ref") {
      const empty = <option value="">— nieprzydzielono —</option>;
      if (f.ref === "vehicles")
        return (
          <select {...common} onChange={change} className={cls}>
            {empty}
            {(opts?.vehicles ?? []).map((v) => {
              const tooSmall = weight > 0 && weight > v.payloadKg;
              return (
                <option key={v.id} value={v.id} disabled={tooSmall}>
                  {v.plate} · {VEHICLE_TYPES.find((t) => t.value === v.type)?.label.split(" ")[0]} {v.make} · {fmtNum(v.payloadKg)} kg{tooSmall ? " (za mała ładowność)" : ""}
                </option>
              );
            })}
          </select>
        );
      return (
        <select {...common} onChange={change} className={cls}>
          {empty}
          {(opts?.drivers ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}{d.adr === "tak" ? " · ADR" : ""}</option>)}
        </select>
      );
    }
    return (
      <input
        {...common}
        onChange={change}
        type={f.kind === "number" ? "number" : f.kind === "date" ? "date" : "text"}
        inputMode={f.kind === "number" ? (f.decimal ? "decimal" : "numeric") : undefined}
        step={f.decimal ? "0.01" : undefined}
        placeholder={f.placeholder}
        className={cls}
      />
    );
  }

  const groups = [...new Set(fields.map((f) => f.group))];

  return (
    <form onSubmit={onSubmit} noValidate aria-label={`Formularz: ${res.singular}`} className="max-w-[820px] space-y-5">
      {groups.map((g) => (
        <fieldset key={g} className={`${card} p-5 sm:p-6`}>
          <legend className="sr-only">{g}</legend>
          <h2 className="text-base font-bold" aria-hidden="true">{g}</h2>
          <div className="mt-4 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {fields.filter((f) => f.group === g).map((f) => (
              <div key={f.name} className={f.wide ? "sm:col-span-2" : ""}>
                <Field label={f.label + (f.required === false ? " (opcjonalnie)" : "")} error={errorFor(f.name)}>
                  {control(f)}
                </Field>
              </div>
            ))}
          </div>
        </fieldset>
      ))}

      {formError ? <p role="alert" className="rounded-lg bg-danger-bg px-4 py-3 text-danger">{formError}</p> : null}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy ? "Zapisywanie…" : mode === "edit" ? "Zapisz zmiany" : "Zapisz"}
        </button>
        <button type="button" onClick={() => router.back()} className={buttonClass}>Anuluj</button>
        <span aria-live="polite" className="text-sm font-medium text-ok">{state === "saved" ? "Zapisano" : ""}</span>
      </div>
    </form>
  );
}
