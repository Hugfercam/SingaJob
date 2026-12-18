import { useRef, useState } from "react";
import Image from "next/image";
import { buttonClass, Card, SectionTitle } from "@/components/ui/primitives";
import { defaultBrand, logoLimit, logoTypes, palettes, type Brand } from "@/lib/company/brand";

export function BrandEditor({ brand, change, loading, setLoading }: {
  brand: Brand;
  change: (patch: Partial<Brand>, file?: File | null) => void;
  loading: boolean;
  setLoading: (active: boolean) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  async function select(file: File) {
    setError("");
    if (!logoTypes.includes(file.type) || !file.size || file.size > logoLimit) {
      setError("Usa un PNG, JPEG o WebP de hasta 750 KB.");
      return;
    }
    setLoading(true);
    try {
      const url = URL.createObjectURL(file);
      try {
        const image = new window.Image();
        image.src = url;
        await image.decode();
        if (image.naturalWidth * image.naturalHeight > 12000000) throw new Error();
      } finally {
        URL.revokeObjectURL(url);
      }
      const logo = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      change({ logo }, file);
    } catch {
      setError("No se pudo leer la imagen. Prueba otro archivo de hasta 12 megapíxeles.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-panel @xl:p-6">
      <SectionTitle>Logotipo</SectionTitle>
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid h-20 w-32 place-items-center rounded-control border border-dashed border-control bg-surface p-2">
          {brand.logo ? <Image unoptimized src={brand.logo} width={112} height={60} alt="Logotipo de empresa" className="h-full max-h-15 w-full object-contain" /> :
            <svg aria-hidden="true" className="size-8 text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="2" /><path d="m3 18 5-5 3 3 5-6 5 6" />
            </svg>}
        </div>
        <input hidden ref={picker} type="file" accept={logoTypes.join(",")} aria-label="Archivo del logotipo"
          onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void select(file);
          }} />
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" className={buttonClass({ variant: "secondary", size: "sm" })} onClick={() => picker.current?.click()}>
            {loading ? "Leyendo…" : brand.logo ? "Cambiar logo" : "Subir logo"}
          </button>
          {brand.logo && <button type="button" className={buttonClass({ variant: "ghost", size: "sm" })}
            onClick={() => { setError(""); change({ logo: null }, null); }}>Quitar</button>}
        </div>
      </div>
      <p className="text-sm text-ink-soft">PNG, JPEG o WebP de hasta 750 KB. Para un fondo transparente, usa PNG o WebP.</p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <hr className="border-line" />
      <SectionTitle>Colores corporativos</SectionTitle>
      <div className="grid gap-3 @md:grid-cols-2">
        {(["primary", "secondary"] as const).map(key => (
          <label key={key} className="text-sm font-medium">
            {key === "primary" ? "Principal" : "Secundario"}
            <span className="mt-1 flex items-center gap-2 rounded-control border border-control px-2">
              <input type="color" className="tap w-12 cursor-pointer" value={brand[key]}
                onChange={event => change({ [key]: event.target.value.toUpperCase() })} />
              <span className="font-mono">{brand[key]}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="text-sm font-medium">Paletas sugeridas</p>
      <div className="grid gap-2 @md:grid-cols-2">
        {palettes.map(([name, primary, secondary]) => (
          <button type="button" key={name} aria-pressed={brand.primary === primary && brand.secondary === secondary}
            onClick={() => change({ primary, secondary })}
            className="tap flex items-center gap-2 rounded-control border border-line px-3 text-sm font-medium hover:bg-brand-soft aria-pressed:border-brand aria-pressed:bg-brand-soft">
            <span className="flex shrink-0 -space-x-1" aria-hidden="true">
              {[primary, secondary].map(color => <span key={color} className="size-5 rounded-full ring-1 ring-surface" style={{ backgroundColor: color }} />)}
            </span>
            {name}
          </button>
        ))}
      </div>
      <button type="button" className="tap self-start text-sm font-semibold text-brand underline underline-offset-4"
        onClick={() => change({ primary: defaultBrand.primary, secondary: defaultBrand.secondary })}>
        Restaurar colores de SignaJob
      </button>
      <p className="text-sm text-ink-soft">La marca se usará en los PDF y correos de presupuestos y albaranes, también al volver a enviarlos.</p>
    </Card>
  );
}
