import { buttonClass, controlClass } from "@/components/ui/primitives";
import { telLink, whatsappLink } from "@/lib/domain/phone";
import { updateUserContact } from "@/lib/team/actions";
import type { TeamMember } from "@/lib/team/queries";

type Contact = Pick<TeamMember, "id" | "phone" | "email" | "name" | "skills">;

export function ContactActions({ member }: { member: Contact }) {
  const tel = telLink(member.phone);
  const wa = whatsappLink(member.phone);
  const secondary = buttonClass({ variant: "secondary", size: "sm" });
  return (
    <div className="flex flex-wrap gap-2">
      {tel && <a className={secondary} href={tel}>Llamar</a>}
      {wa && <a className={secondary} target="_blank" rel="noreferrer" href={wa}>WhatsApp</a>}
      <a className={secondary} href={"mailto:" + member.email}>Correo</a>
    </div>
  );
}

export function Skills({ skills }: { skills: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {skills.map((skill) => (
        <span key={skill} className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent-ink">
          {skill}
        </span>
      ))}
    </div>
  );
}

export function ContactEditor({ member }: { member: Contact }) {
  return (
    <details className="border-t border-line pt-2">
      <summary className="tap cursor-pointer content-center text-sm font-medium text-brand">
        Editar teléfono y especialidades
      </summary>
      <form action={updateUserContact} className="flex flex-col gap-3 pt-2">
        <input type="hidden" name="userId" value={member.id} />
        <label className="flex flex-col gap-1 text-sm font-medium">
          Teléfono
          <input name="phone" type="tel" defaultValue={member.phone ?? ""} maxLength={40} className={controlClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Especialidades
          <input name="skills" defaultValue={member.skills.join(", ")} className={controlClass} />
          <span className="text-xs font-normal text-ink-soft">Sepáralas con comas.</span>
        </label>
        <button type="submit" className={buttonClass({ size: "sm" })}>Guardar cambios</button>
      </form>
    </details>
  );
}
