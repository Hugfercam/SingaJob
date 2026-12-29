import { tenantScope } from "@/lib/domain/tenant";

export function quoteScope(companyId: string) {
  const scope = tenantScope(companyId);
  return {
    ...scope, client: scope,
    AND: [
      { OR: [{ projectId: null }, { project: { ...scope, client: scope } }] },
      { OR: [{ convertedWorkOrderId: null }, { convertedWorkOrder: scope }] },
    ],
  };
}
