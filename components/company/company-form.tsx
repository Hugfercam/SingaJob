"use client";

import { useActionState, useState } from "react";

import { BuildingIcon, CheckCircleIcon } from "@/components/ui/icons";
import { buttonClass, Card, controlClass, Field, SectionTitle } from "@/components/ui/primitives";
import { updateCompany, type CompanyState } from "@/lib/company/actions";
import { DocumentPreview, type CompanyIdentity } from "./document-preview";

function CompanyBanner({ company }: { company: CompanyIdentity }) {
  const initials = company.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return (
    <div className="relative flex items-center gap-4 overflow-hidden rounded-card bg-brand p-panel text-paper shadow-card @xl:p-6 @3xl:pr-64">
      <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-card bg-accent-light font-display text-xl font-bold text-brand @xl:size-20 @xl:text-3xl">
        {initials || <BuildingIcon />}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-widest text-accent-light uppercase">Ficha de empresa</p>
        <p className="my-1 font-display text-2xl leading-tight font-bold @xl:text-3xl">{company.name || "Tu empresa"}</p>
        <p className="text-sm text-paper/90">
          {[company.cif && "CIF " + company.cif, company.phone].filter(Boolean).join(" · ") || "Datos del emisor"}
        </p>
      </div>
      <svg aria-hidden="true" viewBox="0 0 260 128" fill="none" stroke="currentColor" strokeLinejoin="round"
        className="absolute right-0 bottom-0 hidden w-64 text-accent-light/60 @3xl:block">
        <path strokeOpacity=".35" d="M22 18h238M22 48h238M22 78h238M22 108h238M52 5v123M82 5v123M112 5v123M142 5v123M172 5v123M202 5v123M232 5v123" />
        <path d="M28 128V92l43-22 33 16v42M71 70v58M90 79V39l53-27 53 27v27M143 12v116M90 46l53-27 53 27M104 108l39-20 23 12M166 128V78l42-21 52 26M208 57v71M166 85l42-21 52 26" />
        <path d="M38 96l23-12v10l-23 12zm0 20 23-12v10l-23 12zM103 49l28-14v9l-28 14zm0 18 28-14v9l-28 14zm0 18 28-14v9l-28 14zM155 35l28 14v9l-28-14zm0 18 24 12M179 90l18-9v10l-18 9zm0 18 18-9v10l-18 9zM220 81l28 14v10l-28-14zm0 18 28 14v10l-28-14z" />
      </svg>
    </div>
  );
}

export function CompanyForm({ defaultValues }: { defaultValues: CompanyIdentity }) {
  const [values, setValues] = useState(defaultValues);
  const [saved, setSaved] = useState(defaultValues);
  const [edited, setEdited] = useState(false);
  const company = {
    name: values.name.trim(),
    cif: values.cif.trim(),
    address: values.address.trim(),
    phone: values.phone.trim(),
  };
  const dirty = (Object.keys(company) as (keyof CompanyIdentity)[]).some((key) => company[key] !== saved[key]);

  const [state, formAction, pending] = useActionState(
    async (previous: CompanyState, data: FormData) => {
      const result = await updateCompany(previous, data);
      if (result && "ok" in result) {
        setSaved(company);
        setValues(company);
      }
      setEdited(false);
      return result;
    },
    null,
  );

  function input(key: keyof CompanyIdentity) {
    return {
      id: key,
      name: key,
      value: values[key],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        setValues({ ...values, [key]: event.target.value });
        setEdited(true);
      },
      readOnly: pending,
      className: controlClass + " min-w-0",
    };
  }

  return (
    <>
      <CompanyBanner company={company} />
      <div className="grid grid-cols-1 items-start gap-5 @3xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <form id="datos" action={formAction} className="flex min-w-0 scroll-mt-32 flex-col gap-4">
          <Card as="section" className="flex flex-col gap-4 p-panel">
            <SectionTitle>Datos fiscales</SectionTitle>
            <Field label="Nombre de la empresa" htmlFor="name" required>
              <input {...input("name")} autoComplete="organization" required minLength={2} maxLength={120} />
            </Field>
            <Field label="CIF" htmlFor="cif">
              <input {...input("cif")} maxLength={20} autoCapitalize="characters" />
            </Field>
          </Card>

          <Card as="section" className="flex flex-col gap-4 p-panel">
            <SectionTitle>Dirección y contacto</SectionTitle>
            <Field label="Dirección" htmlFor="address">
              <input {...input("address")} maxLength={160} autoComplete="street-address" />
            </Field>
            <Field label="Teléfono" htmlFor="phone">
              <input {...input("phone")} type="tel" maxLength={30} autoComplete="tel" />
            </Field>
          </Card>

          <p className="text-sm text-ink-soft">
            Los presupuestos y albaranes se generan con los datos guardados, incluso si vuelves a descargar un documento anterior.
          </p>
          {!edited && state && "error" in state && (
            <p role="alert" className="rounded-control bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span role="status" className="inline-flex items-center gap-1 text-sm font-medium">
              {dirty ? (
                <span className="text-warn">Cambios sin guardar</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-accent-ink">
                  <CheckCircleIcon />{!edited && state && "ok" in state ? "Datos guardados" : "Sin cambios pendientes"}
                </span>
              )}
            </span>
            <div className="flex flex-wrap gap-2">
              {dirty && (
                <button type="button" disabled={pending} className={buttonClass({ variant: "ghost", size: "sm" })}
                  onClick={() => { setValues(saved); setEdited(true); }}>
                  Descartar
                </button>
              )}
              <button type="submit" disabled={pending || !dirty} className={buttonClass({ size: "md" })}>
                {pending ? "Guardando…" : "Guardar datos"}
              </button>
            </div>
          </div>
          <a href="#documentos" className="tap inline-flex items-center self-start text-sm font-medium text-brand underline @3xl:hidden">
            Ver documentos ↓
          </a>
        </form>
        <DocumentPreview company={company} />
      </div>
    </>
  );
}
