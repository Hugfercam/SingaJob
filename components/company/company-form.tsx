"use client";

import { useActionState, useRef, useState } from "react";

import Image from "next/image";
import { defaultBrand, inkOn, type Brand } from "@/lib/company/brand";
import { commercialDraft, emptyCommercial, parseCommercial, type CommercialDraft } from "@/lib/company/commercial";
import { AppearanceEditor } from "./appearance-editor";
import { CommercialEditor } from "./commercial-editor";
import { BrandEditor } from "./brand-editor";
import { BuildingIcon, CheckCircleIcon } from "@/components/ui/icons";
import { buttonClass, Card, controlClass, Field, SectionTitle } from "@/components/ui/primitives";
import { updateCompany, type CompanyState } from "@/lib/company/actions";
import { DocumentPreview, type CompanyIdentity } from "./document-preview";

const fields = [
  ["name", "nombre"], ["cif", "CIF"], ["address", "dirección"], ["phone", "teléfono"],
] as const;

function CompanyBanner({ company, brand }: { company: CompanyIdentity; brand: Brand }) {
  const initials = company.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return (
    <div style={{ backgroundColor: brand.primary, color: inkOn(brand.primary), borderBottom: "5px solid " + brand.secondary }} className="relative flex items-center gap-4 overflow-hidden bg-brand p-panel text-paper shadow-card @xl:p-6 @3xl:pr-64">
      {brand.logo ? (
        <Image src={brand.logo} unoptimized alt="" width={100} height={80}
          className="h-14 w-20 shrink-0 rounded-control bg-surface object-contain p-1 @xl:h-20 @xl:w-32" />
      ) : <span aria-hidden="true" style={{ backgroundColor: brand.secondary, color: inkOn(brand.secondary) }} className="grid size-14 shrink-0 place-items-center rounded-card bg-accent-light font-display text-xl font-bold text-brand @xl:size-20 @xl:text-3xl">
        {initials || <BuildingIcon />}
      </span>}
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-widest uppercase">Identidad del emisor</p>
        <p className="my-1 font-display text-2xl leading-tight font-bold @xl:text-3xl">{company.name || "Tu empresa"}</p>
        <p className="text-sm">
          {[company.cif && "CIF " + company.cif, company.phone].filter(Boolean).join(" · ") || "Datos del emisor"}
        </p>
      </div>
      <svg aria-hidden="true" viewBox="0 0 260 128" fill="none" stroke="currentColor" strokeLinejoin="round"
        className="absolute right-0 bottom-0 hidden w-64 opacity-50 @3xl:block">
        <path strokeOpacity=".35" d="M22 18h238M22 48h238M22 78h238M22 108h238M52 5v123M82 5v123M112 5v123M142 5v123M172 5v123M202 5v123M232 5v123" />
        <path d="M28 128V92l43-22 33 16v42M71 70v58M90 79V39l53-27 53 27v27M143 12v116M90 46l53-27 53 27M104 108l39-20 23 12M166 128V78l42-21 52 26M208 57v71M166 85l42-21 52 26" />
        <path d="M38 96l23-12v10l-23 12zm0 20 23-12v10l-23 12zM103 49l28-14v9l-28 14zm0 18 28-14v9l-28 14zm0 18 28-14v9l-28 14zM155 35l28 14v9l-28-14zm0 18 24 12M179 90l18-9v10l-18 9zm0 18 18-9v10l-18 9zM220 81l28 14v10l-28-14zm0 18 28 14v10l-28-14z" />
      </svg>
    </div>
  );
}

export function CompanyForm({ defaultValues, initialBrand, initialUseInApp = false, initialCommercial = emptyCommercial }: {
  defaultValues: CompanyIdentity; initialBrand?: Brand; initialUseInApp?: boolean; initialCommercial?: CommercialDraft;
}) {
  const [commercial, setCommercial] = useState(initialCommercial);
  const [savedCommercial, setSavedCommercial] = useState(initialCommercial);
  const commercialDirty = (Object.keys(commercial) as (keyof CommercialDraft)[])
    .some(key => commercial[key] !== savedCommercial[key]);
  const [brand, setBrand] = useState(initialBrand ?? defaultBrand);
  const [savedBrand, setSavedBrand] = useState(initialBrand ?? defaultBrand);
  const [useInApp, setUseInApp] = useState(initialUseInApp);
  const [savedUseInApp, setSavedUseInApp] = useState(initialUseInApp);
  const [hasBrand, setHasBrand] = useState(!!initialBrand);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [section, setSection] = useState("Datos");
  const [preview, setPreview] = useState(false);
  const dataButton = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(defaultValues);
  const [saved, setSaved] = useState(defaultValues);
  const [edited, setEdited] = useState(false);
  const company = {
    name: values.name.trim(),
    cif: values.cif.trim(),
    address: values.address.trim(),
    phone: values.phone.trim(),
  };
  const missing = fields.filter(([key]) => !company[key] || (key === "name" && company.name.length < 2));
  const next = missing[0];
  const logoChanged = brand.logo !== savedBrand.logo;
  const brandDirty = logoChanged || brand.primary !== savedBrand.primary || brand.secondary !== savedBrand.secondary;
  const appearanceAvailable = hasBrand || brandDirty;
  const enabled = appearanceAvailable && useInApp;
  const appearanceDirty = enabled !== savedUseInApp;
  const dirty = appearanceDirty || commercialDirty || brandDirty || (Object.keys(company) as (keyof CompanyIdentity)[]).some((key) => company[key] !== saved[key]);

  const [state, formAction, pending] = useActionState(
    async (_previous: CompanyState, data: FormData) => {
      if (company.name.length < 2) {
        setEdited(false);
        completeNext();
        return { error: "El nombre de la empresa debe tener al menos dos caracteres." };
      }
      const defaults = parseCommercial(commercial);
      if (commercialDirty) {
        if (!defaults) {
          setEdited(false);
          setSection("Condiciones");
          setPreview(false);
          requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>("#validityDays")?.focus());
          return { error: "Indica entre 1 y 365 días de validez o deja el campo vacío." };
        }
        data.set("commercial", "yes");
        for (const [key, value] of Object.entries(commercial)) data.set(key, value);
      }
      if (appearanceDirty) data.set("appearance", enabled ? "company" : "signajob");
      if (brandDirty) {
        data.set("brand", "yes");
        data.set("primary", brand.primary);
        data.set("secondary", brand.secondary);
        if (logoChanged && file) data.set("logo", file);
        if (logoChanged && !brand.logo) data.set("removeLogo", "yes");
      }
      const result = await updateCompany(null, data).catch(() => ({ error: "No se pudo confirmar el guardado. Revisa la conexión y vuelve a intentarlo." }));
      if (result && "ok" in result) {
        const current = result.logo === undefined ? brand : { ...brand, logo: result.logo };
        if (brandDirty) setHasBrand(true);
        setSavedUseInApp(enabled);
        setSavedBrand(current);
        setBrand(current);
        setFile(null);
        if (commercialDirty) {
          const clean = commercialDraft(defaults);
          setCommercial(clean);
          setSavedCommercial(clean);
        }
        setSaved(company);
        setValues(company);
      }
      setEdited(false);
      return result;
    },
    null,
  );

  function completeNext() {
    if (!next) return;
    setPreview(false);
    setSection("Datos");
    requestAnimationFrame(() => {
      const field = form.current?.elements.namedItem(next[0]);
      if (field instanceof HTMLInputElement) {
        field.focus({ preventScroll: true });
        field.scrollIntoView({ block: "center" });
      }
    });
  }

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
      <Card className="overflow-hidden">
        <CompanyBanner company={company} brand={brand} />
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-2 gap-y-1 px-panel py-1 @xl:px-6">
          <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span aria-hidden="true" className="hidden gap-1 @md:flex">
              {fields.map(([key], index) => (
                <span key={key} className={`h-1.5 w-5 rounded-full ${index < fields.length - missing.length ? "bg-accent-ink" : "bg-line"}`} />
              ))}
            </span>
            <span className="font-medium">{fields.length - missing.length} de {fields.length} datos completos</span>
            {dirty && <span className="text-warn">Sin guardar</span>}
          </div>
          {next && (
            <button type="button" className="tap text-sm font-semibold text-accent-ink hover:underline" onClick={completeNext}>
              {next[0] === "name" ? "Revisar" : "Añadir"} {next[1]} →
            </button>
          )}
        </div>
      </Card>
      <div role="group" aria-label="Sección de identidad" className="grid grid-cols-2 rounded-control border border-line bg-surface p-1 @lg:flex @3xl:self-start">
        {["Datos", "Marca", "Condiciones", "Documentos"].map((label, index) => (
          <button type="button" key={label} ref={index === 0 ? dataButton : undefined}
            aria-pressed={label === "Documentos" ? preview : !preview && section === label}
            disabled={pending || uploading} onClick={() => {
              setPreview(label === "Documentos");
              if (label !== "Documentos") setSection(label);
            }}
            className={`tap flex-auto rounded-control px-2 text-sm font-semibold text-brand aria-pressed:bg-brand aria-pressed:text-paper @3xl:px-8 ${label === "Documentos" ? "@3xl:hidden" : ""}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 items-start gap-5 @3xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <form ref={form} id="datos" action={formAction} noValidate className={`min-w-0 flex-col gap-4 @3xl:flex ${preview ? "hidden" : "flex"}`}>
          <fieldset hidden={section !== "Condiciones"} disabled={pending} className="min-w-0">
            <CommercialEditor value={commercial} change={next => { setCommercial(next); setEdited(true); }} />
          </fieldset>
          <fieldset hidden={section !== "Marca"} disabled={pending || uploading} className="min-w-0">
            <AppearanceEditor companyName={company.name || "Tu empresa"} brand={brand}
              available={appearanceAvailable} enabled={enabled}
              change={next => { setUseInApp(next); setEdited(true); }} />
            <BrandEditor brand={brand} loading={uploading} setLoading={setUploading}
              change={(patch, image) => {
                setBrand(current => ({ ...current, ...patch }));
                if (image !== undefined) setFile(image);
                setEdited(true);
              }} />
          </fieldset>
          <Card as="section" className={`flex-col gap-4 p-panel @xl:p-6 ${section !== "Datos" ? "hidden" : "flex"}`}>
            <SectionTitle>Datos fiscales</SectionTitle>
            <Field label="Nombre de la empresa" htmlFor="name" required>
              <input {...input("name")} autoComplete="organization" required minLength={2} maxLength={120} />
            </Field>
            <Field label="CIF" htmlFor="cif">
              <input {...input("cif")} maxLength={20} autoCapitalize="characters" />
            </Field>
            <hr className="my-1 border-line" />
            <SectionTitle>Dirección y contacto</SectionTitle>
            <Field label="Dirección" htmlFor="address">
              <input {...input("address")} maxLength={160} autoComplete="street-address" />
            </Field>
            <Field label="Teléfono" htmlFor="phone">
              <input {...input("phone")} type="tel" maxLength={30} autoComplete="tel" />
            </Field>
          </Card>

          <p hidden={section !== "Datos"} className="text-sm text-ink-soft">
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
                <button type="button" disabled={pending || uploading} className={buttonClass({ variant: "ghost", size: "sm" })}
                  onClick={() => { setUseInApp(savedUseInApp); setCommercial(savedCommercial); setValues(saved); setBrand(savedBrand); setFile(null); setEdited(true); }}>
                  Descartar
                </button>
              )}
              <button type="submit" disabled={pending || uploading || !dirty} className={buttonClass({ size: "md" })}>
                {pending ? "Guardando…" : brandDirty || commercialDirty || appearanceDirty ? "Guardar cambios" : "Guardar datos"}
              </button>
            </div>
          </div>
        </form>
        <div className={`min-w-0 @3xl:sticky @3xl:top-32 @3xl:block ${preview ? "block" : "hidden"}`}>
          <DocumentPreview commercial={commercial} company={company} brand={hasBrand || brandDirty ? brand : undefined} dirty={dirty} />
          <button type="button" onClick={() => { setPreview(false); setSection("Datos"); dataButton.current?.focus(); dataButton.current?.scrollIntoView({ block: "center" }); }}
            className="tap mt-2 text-sm font-semibold text-brand underline @3xl:hidden">
            Volver a los datos
          </button>
        </div>
      </div>
    </>
  );
}
