import { SiteReferenceForm } from "@/components/clients/site-reference";
import { SiteReviews } from "@/components/work-orders/site-reviews";
import { activePolicy } from "@/lib/work-orders/site-service";
import { ownerKey } from "@/lib/offline/owner";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AttachmentGallery } from "@/components/work-orders/attachment-gallery";
import { PdfActions } from "@/components/work-orders/pdf-actions";
import { PhotoUpload } from "@/components/work-orders/photo-upload";
import { SignaturePad } from "@/components/work-orders/signature-pad";
import { StatusTrail } from "@/components/work-orders/status-trail";
import { WorkOrderFields } from "@/components/work-orders/work-order-fields";
import { WorkOrderLines } from "@/components/work-orders/work-order-lines";
import { WorkOrderStatusButtons } from "@/components/work-orders/work-order-status-buttons";
import {
  Card,
  SectionTitle,
  StatusBadge,
  type Tone,
} from "@/components/ui/primitives";
import { requireSession } from "@/lib/auth/guards";
import { assignWorkOrder } from "@/lib/team/actions";
import { workOrderStatusLabel } from "@/lib/domain/work-orders";
import { Role, type WorkOrderStatus } from "@/lib/generated/prisma/client";
import { linesTotalCents, listLines } from "@/lib/work-orders/lines";
import { formatCents } from "@/lib/work-orders/money";
import { getWorkOrder, listAssignableUsers } from "@/lib/work-orders/queries";

export const metadata: Metadata = {
  title: "Parte",
};

// Depende de la sesión: nunca se prerenderiza.
export const instant = false;

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const TONE: Record<WorkOrderStatus, Tone> = {
  PENDING: "neutral",
  IN_PROGRESS: "active",
  COMPLETED: "done",
  CANCELLED: "danger",
};

export default async function WorkOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const auth = await requireSession();
  const { id } = await params;

  const viewer = { role: auth.user.role, userId: auth.user.id };
  const workOrder = await getWorkOrder(auth.company.id, id, viewer);

  if (!workOrder) {
    notFound();
  }

  const [lines, siteOptions] = await Promise.all([
    listLines(auth.company.id, workOrder.id, viewer),
    activePolicy(auth.company.id).catch(() => null),
  ]);
  const owner = ownerKey(auth.company.id, auth.user.id);

  const isOffice =
    auth.user.role === Role.ADMIN || auth.user.role === Role.MANAGER;
  const isClosed =
    workOrder.status === "COMPLETED" || workOrder.status === "CANCELLED";

  const technicians = isOffice
    ? await listAssignableUsers(auth.company.id)
    : [];

  const photos = workOrder.attachments.filter((item) => item.kind === "PHOTO");
  const hasClientSignature = workOrder.attachments.some(
    (item) => item.kind === "SIGNATURE_CLIENT",
  );
  const hasTechnicianSignature = workOrder.attachments.some(
    (item) => item.kind === "SIGNATURE_TECHNICIAN",
  );

  return (
    <>
      <header className="flex flex-col gap-3 rounded-card bg-brand p-5 text-paper shadow-card">
        <div className="flex items-center justify-between gap-2">
          <Link href="/partes" className="tap inline-flex items-center text-sm font-semibold text-accent-light">← Partes</Link>
          <span className="inline-flex rounded-md bg-surface">
            <StatusBadge tone={TONE[workOrder.status]}>
              {workOrderStatusLabel(workOrder.status)}
            </StatusBadge>
          </span>
        </div>
        <h1 className="font-display text-3xl leading-tight font-semibold wrap-anywhere">
          {workOrder.title}
        </h1>
        <p className="text-sm wrap-anywhere text-paper/90">
          {workOrder.clientName}
          {workOrder.projectName && (
            <> · {isOffice && workOrder.projectId ? (
              <Link className="font-medium text-accent-light underline underline-offset-4" href={`/clientes/${workOrder.clientId}/obras/${workOrder.projectId}`}>
                {workOrder.projectName}
              </Link>
            ) : workOrder.projectName}</>
          )}
        </p>
        {workOrder.clientAddress && <p className="text-sm wrap-anywhere">{workOrder.clientAddress}</p>}
        {workOrder.status !== "CANCELLED" && (
          <div className="rounded-control bg-surface px-3 py-2">
            <StatusTrail status={workOrder.status} />
          </div>
        )}
      </header>

      {isClosed && (
        <p role="status" className="rounded-card bg-surface p-4 font-semibold text-ink">
          {workOrder.status === "COMPLETED"
            ? <span className="text-accent-ink">✓ Trabajo completado. El parte está cerrado.</span>
            : <span className="text-danger">Parte cancelado. Solo lectura.</span>}
        </p>
      )}

      {workOrder.status === "COMPLETED" && (
        <section className="flex flex-col gap-3">
          <SectionTitle>Albarán</SectionTitle>
          <PdfActions
            workOrderId={workOrder.id}
            title={workOrder.title}
            clientEmail={workOrder.clientEmail}
          />
        </section>
      )}

      <nav aria-label="Secciones del parte" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["campos", "Campos", workOrder.fields.length],
          ["materiales", "Materiales", lines.length],
          ["fotos", "Fotos", photos.length],
          ...(!isClosed ? [["firmas", "Firmas", Number(hasClientSignature) + Number(hasTechnicianSignature)]] : []),
        ].map(([id, label, count]) => (
          <a key={id} href={`#${id}`} className="tap flex items-center justify-between gap-1 rounded-control border border-line bg-surface px-2 py-2 text-sm font-semibold text-brand hover:bg-brand-soft">
            {label}<span className="tabular rounded-md bg-accent-soft px-1.5 text-xs text-accent-ink">{count}</span>
          </a>
        ))}
      </nav>

      {(!isClosed || (isOffice && !workOrder.projectId && workOrder.pendingLocation)) &&
        <SiteReferenceForm key={owner + workOrder.id + ":location" + isClosed} workOrderId={workOrder.id} closed={isClosed}
        projectId={workOrder.projectId ?? undefined} owner={owner} office={isOffice} />}
      {siteOptions && <SiteReviews key={owner + workOrder.id} workOrderId={workOrder.id} owner={owner} office={isOffice} />}
      <details>
        <summary className="tap cursor-pointer py-3 text-sm font-semibold text-brand">Datos del parte</summary>
        <Card className="flex flex-col divide-y divide-line text-sm">
          {[
            { label: "Dirección", value: workOrder.clientAddress },
            { label: "Asignado a", value: workOrder.assigneeName ?? "sin asignar" },
            { label: "Plantilla", value: workOrder.templateName ?? "sin plantilla" },
            { label: "Creado", value: dateFormat.format(workOrder.createdAt) },
            workOrder.completedAt
              ? {
                  label: "Completado",
                  value: dateFormat.format(workOrder.completedAt),
                }
              : null,
          ]
            .filter((row): row is { label: string; value: string } => row !== null)
            .map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-4 px-4 py-2 first:pt-3 last:pb-3"
              >
                <span className="text-ink-soft">{row.label}</span>
                <span className="tabular text-right wrap-anywhere text-ink">{row.value}</span>
              </div>
            ))}
        </Card>
      </details>

      {isOffice && workOrder.status !== "COMPLETED" && workOrder.status !== "CANCELLED" ? (
        <form action={assignWorkOrder} className="flex items-end gap-2">
          <input type="hidden" name="workOrderId" value={workOrder.id} />
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-medium text-ink">
            Técnico asignado
            <select
              name="userId"
              defaultValue=""
              className="tap w-full rounded-control border border-line bg-surface px-3 py-2 text-base text-ink"
            >
              <option value="">Sin asignar</option>
              {technicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="tap shrink-0 rounded-control border border-line px-3 py-2 text-sm font-medium text-ink"
          >
            Asignar
          </button>
        </form>
      ) : null}

      <section id="campos" className="scroll-mt-36 flex flex-col gap-3">
        <SectionTitle>Campos del parte</SectionTitle>
        <Card className="px-4 py-4">
          <WorkOrderFields
            workOrderId={workOrder.id}
            fields={workOrder.fields}
            values={workOrder.values}
            readOnly={isClosed}
          />
        </Card>
      </section>

      <section id="materiales" className="scroll-mt-36 flex flex-col gap-3">
        <SectionTitle
          action={
            lines.length > 0 ? (
              <span className="tabular text-sm font-semibold text-ink">
                {formatCents(linesTotalCents(lines))}
              </span>
            ) : null
          }
        >
          Materiales e importes
        </SectionTitle>
        <Card className="px-4 py-4">
          <WorkOrderLines
            workOrderId={workOrder.id}
            lines={lines}
            readOnly={isClosed}
          />
        </Card>
      </section>

      <section id="fotos" className="scroll-mt-36 flex flex-col gap-3">
        <SectionTitle
          action={
            photos.length > 0 ? (
              <span className="text-sm text-ink-soft">{photos.length}</span>
            ) : null
          }
        >
          Fotos
        </SectionTitle>

        <AttachmentGallery
          workOrderId={workOrder.id}
          attachments={photos}
          readOnly={isClosed}
        />

        {isClosed ? null : (
          <PhotoUpload workOrderId={workOrder.id} disabled={isClosed} />
        )}
      </section>

      {isClosed ? null : (
        <section id="firmas" className="scroll-mt-36 flex flex-col gap-3">
          <SectionTitle>Firmas</SectionTitle>

          {hasClientSignature ? (
            <AttachmentGallery
              workOrderId={workOrder.id}
              attachments={workOrder.attachments.filter(
                (item) => item.kind === "SIGNATURE_CLIENT",
              )}
            />
          ) : (
            <Card className="px-4 py-4">
              <SignaturePad
                workOrderId={workOrder.id}
                kind="SIGNATURE_CLIENT"
                title="Firma del cliente"
              />
            </Card>
          )}

          {hasTechnicianSignature ? (
            <AttachmentGallery
              workOrderId={workOrder.id}
              attachments={workOrder.attachments.filter(
                (item) => item.kind === "SIGNATURE_TECHNICIAN",
              )}
            />
          ) : (
            <Card className="px-4 py-4">
              <SignaturePad
                workOrderId={workOrder.id}
                kind="SIGNATURE_TECHNICIAN"
                title="Firma del técnico"
              />
            </Card>
          )}
        </section>
      )}

      <Link
        href="/partes"
        className="text-sm font-medium text-brand underline underline-offset-4"
      >
        Volver a partes
      </Link>

      {!isClosed && (
        <WorkOrderStatusButtons
          key={workOrder.status}
          workOrderId={workOrder.id}
          status={workOrder.status}
          canCancel={isOffice}
          owner={owner}
          siteOptions={isOffice ? null : siteOptions}
        />
      )}
    </>
  );
}
